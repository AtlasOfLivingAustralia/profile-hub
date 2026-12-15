(function() {
    "use strict";

    function SoundController($modal, util, profileService, messageService) {
        var self = this;

        self.isReadOnly = self.readonly();
        self.isEditable = !self.isReadOnly;
        self.sounds = [];
        self.audioReloadVersions = {};
        self.opusId = util.getEntityId("opus");
        self.profileId = util.getEntityId("profile");

        self.refresh = function() {
            return profileService.getAttachmentMetadata(self.opusId, self.profileId, null).then(function(attachments) {
                self.profile.attachments = attachments;
                self.sounds = _.filter(attachments, function(attachment) {
                    return attachment.type === 'sound';
                });
                return true;
            }, function() {
                messageService.alert("An error occurred while retrieving sounds");
                return false;
            });
        };

        self.rawUrl = function(sound) {
            if (!sound || !sound.uuid ||
                !self.profile || !self.profile.uuid ||
                !self.opus || !self.opus.uuid) {
                return null;
            }

            return util.contextRoot() + "/opus/" + encodeURIComponent(self.opus.uuid) + "/profile/" +
                encodeURIComponent(self.profile.uuid) + "/sound/" + encodeURIComponent(sound.uuid);
        };

        self.qrUrl = function(sound) {
            var url = self.rawUrl(sound);
            return url ? url + "/qr" : null;
        };

        self.savePrimarySound = function() {
            profileService.setPrimaryMultimedia(self.profile, self.profile.primaryAudio, self.profile.primaryVideo).then(function() {
                messageService.info("Updated primary sound");
                self.SoundForm.$setPristine();
            }, function() {
                messageService.alert("Failed to update the primary sound");
            });
        };

        self.hasPrimarySound = function() {
            return _.some(self.sounds, function(sound) {
                return sound.uuid === self.profile.primaryAudio;
            });
        };

        self.clearPrimarySound = function() {
            if (self.hasPrimarySound()) {
                var previousPrimaryAudio = self.profile.primaryAudio;

                self.profile.primaryAudio = null;

                profileService.setPrimaryMultimedia(
                    self.profile,
                    null,
                    self.profile.primaryVideo
                ).then(function() {
                    messageService.info("Primary sound unset");
                    self.SoundForm.$setPristine();
                }, function() {
                    self.profile.primaryAudio = previousPrimaryAudio;
                    messageService.alert("Failed to unset the primary sound");
                });
            }
        };

        self.deleteSound = function(sound) {
            util.confirm("Are you sure you wish to delete this sound? This operation cannot be undone.").then(function() {
                profileService.deleteAttachment(self.opusId, self.profileId, sound.uuid).then(function() {
                    if (self.profile.primaryAudio === sound.uuid) {
                        self.profile.primaryAudio = null;
                    }
                    self.refresh();
                }, function() {
                    messageService.alert("An error occurred while deleting the sound");
                });
            });
        };

        self.addSound = function() {
            showSoundDialog({type: 'sound'});
        };

        self.editSound = function(sound) {
            showSoundDialog(sound);
        };

        function showSoundDialog(sound) {
            var dialog = $modal.open({
                templateUrl: "/profileEditor/soundUpload.htm",
                controller: "SoundUploadController",
                controllerAs: "soundUploadCtrl",
                size: "md",
                resolve: {
                    sound: function() {
                        return sound;
                    }
                }
            });

            dialog.result.then(function(result) {
                self.refresh().then(function(refreshed) {
                    if (refreshed && result && result.fileReplaced && result.soundUuid) {
                        self.audioReloadVersions[result.soundUuid] =
                            (self.audioReloadVersions[result.soundUuid] || 0) + 1;
                    }
                });
            });
        }

        self.refresh();
    }

    profileEditor.directive('sounds', function() {
        return {
            restrict: 'E',
            scope: {
                profile: '=',
                opus: '=',
                readonly: '='
            },
            controller: ['$modal', 'util', 'profileService', 'messageService', SoundController],
            controllerAs: 'soundCtrl',
            bindToController: true,
            templateUrl: '/profileEditor/sounds.htm'
        };
    });

    profileEditor.controller('SoundUploadController', function(profileService, util, config, $modalInstance,
                                                                Upload, $cacheFactory, $filter, sound) {
        var self = this;

        self.opusId = util.getEntityId('opus');
        self.profileId = util.getEntityId('profile');
        self.metadata = angular.copy(sound || {type: 'sound'});
        self.metadata.type = 'sound';
        self.file = null;
        self.error = null;
        self.maxFileSize = config.maxSoundFileSize;
        self.maxFileSizeMb = (self.maxFileSize / 1000000).toFixed(1);

        profileService.getLicences().then(function(licences) {
            self.licences = $filter('orderBy')(licences, 'name');
            if (!self.metadata.licence && self.licences.length) {
                self.metadata.licence = self.licences[0].name;
            }
        });

        self.ok = function() {
            var file = angular.isArray(self.file) ? self.file[0] : self.file;

            if ((!self.metadata.uuid && !file) || (file && file.size > self.maxFileSize)) {
                self.error = !file ? 'Choose an MP3 or WAV file.' :
                    'The sound file exceeds the maximum size of ' + self.maxFileSizeMb + ' MB.';
                return;
            }

            Upload.upload({
                url: util.contextRoot() + '/opus/' + self.opusId + '/profile/' + self.profileId + '/attachment',
                file: file,
                data: self.metadata
            }).success(function() {
                $cacheFactory.get('$http').removeAll();
                $modalInstance.close({
                    soundUuid: self.metadata.uuid,
                    fileReplaced: !!file
                });
            }).error(function(data) {
                var errorMessage = typeof data === 'string' ? data :
                    (data && data.error ? data.error : null);

                self.error = errorMessage || 'An error occurred while uploading the sound.';
            });
        };

        self.cancel = function() {
            $modalInstance.dismiss('cancel');
        };
    });
})();
