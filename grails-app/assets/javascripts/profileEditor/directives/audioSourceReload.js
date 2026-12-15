
(function() {
    "use strict";

    profileEditor.directive("audioSourceReload", function($timeout) {
        return {
            restrict: "A",
            scope: {
                audioSourceReload: "=",
                audioReloadVersion: "=?"
            },
            link: function(scope, element) {
                scope.$watchGroup(
                    ["audioSourceReload", "audioReloadVersion"],
                    function(values) {
                        if (values[0]) {
                            $timeout(function() {
                                element[0].load();
                            }, 0);
                        }
                    }
                );
            }
        };
    });
})();
