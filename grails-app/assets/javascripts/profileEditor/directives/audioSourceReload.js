
(function() {
    "use strict";

    profileEditor.directive("audioSourceReload", function($timeout) {
        return {
            restrict: "A",
            scope: {
                audioSourceReload: "="
            },
            link: function(scope, element) {
                scope.$watch("audioSourceReload", function(newUrl) {
                    if (newUrl) {
                        $timeout(function() {
                            element[0].load();
                        }, 0);
                    }
                });
            }
        };
    });
})();
