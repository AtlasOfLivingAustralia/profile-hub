
describe("audioSourceReload directive tests", function () {
    var scope;
    var element;
    var timeout;

    beforeEach(module("profileEditor"));

    beforeEach(inject(function ($compile, $rootScope, $timeout) {
        scope = $rootScope.$new();
        timeout = $timeout;

        scope.soundUrl = null;
        scope.reloadVersion = 0;

        element = $compile(
            '<audio audio-source-reload="soundUrl" audio-reload-version="reloadVersion">' +
            '<source ng-src="{{soundUrl}}" type="audio/wav">' +
            '</audio>'
        )(scope);

        spyOn(element[0], "load");

        scope.$digest();
    }));

    it("should reload audio when the sound URL becomes available", function () {
        scope.soundUrl = "/opus/test/profile/test/sound/test";
        scope.$digest();

        timeout.flush();

        expect(element[0].load).toHaveBeenCalled();
    });

    it("should not reload audio when the URL is missing", function () {
        expect(element[0].load).not.toHaveBeenCalled();
    });


    it("should reload when the version changes but the URL stays the same", function () {
        scope.soundUrl = "/opus/test/profile/test/sound/test";
        scope.$digest();
        timeout.flush();

        element[0].load.calls.reset();

        scope.reloadVersion = 1;
        scope.$digest();
        timeout.flush();

        expect(element[0].load).toHaveBeenCalledTimes(1);
    });

    it("should not reload when the URL and version remain unchanged", function () {
        scope.soundUrl = "/opus/test/profile/test/sound/test";
        scope.$digest();
        timeout.flush();

        element[0].load.calls.reset();

        scope.$digest();

        expect(element[0].load).not.toHaveBeenCalled();
    });
});
