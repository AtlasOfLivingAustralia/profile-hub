describe("SoundUploadController tests", function () {
    var controller;
    var scope;
    var upload;
    var modalInstance;
    var profileService;

    beforeEach(module("profileEditor"));

    beforeEach(inject(function ($controller, $rootScope, _profileService_, $q) {
        scope = $rootScope.$new();
        profileService = _profileService_;

        spyOn(profileService, "getLicences").and.returnValue(
            $q.when([{name: "Test licence"}])
        );

        upload = {
            errorCallback: null,
            upload: jasmine.createSpy("upload").and.callFake(function() {
                return {
                    success: function() {
                        return {
                            error: function(callback) {
                                upload.errorCallback = callback;
                            }
                        };
                    }
                };
            })
        };

        modalInstance = {
            close: jasmine.createSpy("close"),
            dismiss: jasmine.createSpy("dismiss")
        };

        controller = $controller("SoundUploadController", {
            profileService: profileService,
            Upload: upload,
            $modalInstance: modalInstance,
            sound: null
        });

        controller.maxFileSize = 5000000;
        controller.maxFileSizeMb = "5.0";
        controller.metadata.title = "Test sound";
        controller.metadata.licence = "Test licence";
    }));

    it("should reject an oversized file supplied as an array without uploading it", function () {
        controller.file = [{
            name: "too-large.wav",
            size: 5010000,
            type: "audio/wav"
        }];

        controller.ok();

        expect(controller.error).toBe(
            "The sound file exceeds the maximum size of 5.0 MB."
        );
        expect(upload.upload).not.toHaveBeenCalled();
    });

    it("should unwrap a valid file supplied as an array before uploading it", function () {
        var file = {
            name: "valid.wav",
            size: 265000,
            type: "audio/wav"
        };
        controller.file = [file];

        controller.ok();

        expect(upload.upload).toHaveBeenCalled();
        expect(upload.upload.calls.mostRecent().args[0].file).toBe(file);
    });

    it("should upload a replacement file while preserving the existing sound UUID", function () {
        var file = {
            name: "replacement.wav",
            size: 265000,
            type: "audio/wav"
        };

        controller.metadata.uuid = "existing-sound-uuid";
        controller.metadata.filename = "original.mp3";
        controller.file = [file];

        controller.ok();

        expect(upload.upload).toHaveBeenCalled();

        var uploadArgs = upload.upload.calls.mostRecent().args[0];

        expect(uploadArgs.file).toBe(file);
        expect(uploadArgs.data.uuid).toBe("existing-sound-uuid");
    });

    it("should allow metadata-only edits without uploading a replacement file", function () {
        controller.metadata.uuid = "existing-sound-uuid";
        controller.metadata.filename = "original.mp3";
        controller.metadata.title = "Updated sound title";
        controller.file = null;

        controller.ok();

        expect(controller.error).toBeNull();
        expect(upload.upload).toHaveBeenCalled();

        var uploadArgs = upload.upload.calls.mostRecent().args[0];

        expect(uploadArgs.file).toBeNull();
        expect(uploadArgs.data.uuid).toBe("existing-sound-uuid");
        expect(uploadArgs.data.title).toBe("Updated sound title");
    });

    it("should reject an oversized replacement file", function () {
        controller.metadata.uuid = "existing-sound-uuid";
        controller.metadata.filename = "original.mp3";
        controller.file = [{
            name: "too-large.wav",
            size: 5010000,
            type: "audio/wav"
        }];

        controller.ok();

        expect(controller.error).toBe(
            "The sound file exceeds the maximum size of 5.0 MB."
        );

        expect(upload.upload).not.toHaveBeenCalled();
    });


    it("should display a server error when sound replacement fails", function () {
        controller.metadata.uuid = "existing-sound-uuid";
        controller.metadata.filename = "original.mp3";
        controller.file = [{
            name: "replacement.wav",
            size: 265000,
            type: "audio/wav"
        }];

        controller.ok();

        expect(upload.upload).toHaveBeenCalled();
        expect(upload.errorCallback).toEqual(jasmine.any(Function));

        upload.errorCallback({
            error: "Invalid sound file"
        }, 400);

        expect(controller.error).toBe("Invalid sound file");
        expect(modalInstance.close).not.toHaveBeenCalled();
    });
});

describe("Sounds directive URL tests", function () {
    var scope;
    var element;
    var soundCtrl;

    beforeEach(module("profileEditor"));

    beforeEach(inject(function (
        $compile, $rootScope, $q, $templateCache,
        _profileService_, _util_
    ) {
        scope = $rootScope.$new();

        // These are permanent UUIDs, not URL-derived names.
        scope.opus = {
            uuid: "11111111-1111-4111-8111-111111111111"
        };
        scope.profile = {
            uuid: "22222222-2222-4222-8222-222222222222",
            attachments: []
        };
        scope.readonly = function () {
            return true;
        };

        spyOn(_util_, "contextRoot").and.returnValue("/context");
        spyOn(_util_, "getEntityId").and.returnValue("old-name");

        spyOn(_profileService_, "getAttachmentMetadata")
            .and.returnValue($q.when([]));

        $templateCache.put("/profileEditor/sounds.htm", "<div></div>");

        element = $compile(
            '<sounds profile="profile" opus="opus" readonly="readonly"></sounds>'
        )(scope);

        scope.$digest();

        soundCtrl = element.isolateScope().soundCtrl;
    }));

    it("should generate permanent UUID-based sound and QR URLs", function () {
        var sound = {
            uuid: "33333333-3333-4333-8333-333333333333"
        };

        var expectedUrl =
            "/context/opus/11111111-1111-4111-8111-111111111111" +
            "/profile/22222222-2222-4222-8222-222222222222" +
            "/sound/33333333-3333-4333-8333-333333333333";

        expect(soundCtrl.rawUrl(sound)).toBe(expectedUrl);
        expect(soundCtrl.qrUrl(sound)).toBe(expectedUrl + "/qr");
    });
});
