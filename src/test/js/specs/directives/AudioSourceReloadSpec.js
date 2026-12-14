
describe("audioSourceReload directive tests", function () {
    var scope;
    var element;
    var timeout;

    beforeEach(module("profileEditor"));

    beforeEach(inject(function ($compile, $rootScope, $timeout) {
        scope = $rootScope.$new();
        timeout = $timeout;

        scope.soundUrl = null;

        element = $compile(
            '<audio audio-source-reload="soundUrl">' +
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
});
