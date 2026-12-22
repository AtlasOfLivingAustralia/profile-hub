/*
 * Copyright (C) 2021 Atlas of Living Australia
 * All Rights Reserved.
 *
 * The contents of this file are subject to the Mozilla Public
 * License Version 1.1 (the "License"); you may not use this file
 * except in compliance with the License. You may obtain a copy of
 * the License at http://www.mozilla.org/MPL/
 *
 * Software distributed under the License is distributed on an "AS
 * IS" basis, WITHOUT WARRANTY OF ANY KIND, either express or
 * implied. See the License for the specific language governing
 * rights and limitations under the License.
 * 
 * Created by Temi on 13/5/21.
 */
describe('Directive: ckeditor', function () {
    var scope, compile;
    var validTemplate = '<div class="cknode"><textarea ng-model="data" ckeditor="richTextFullToolbar"></textarea><div>';

    var util, element, testScope;

    beforeAll(function () {
        console.log("****** ckeditor Directive Tests ******");
    });
    afterAll(function () {
        console.log("----------------------------");
    });

    beforeEach(function (done) {
        module('profileEditor');

        inject(function ($compile, $rootScope, _$sessionStorage_, _util_) {
            testScope = $rootScope.$new();
            compile = $compile;
            util = _util_;
            testScope.data = "<p>Test</p>";

            element = angular.element(validTemplate);
            $compile(element)(testScope);

            testScope.$digest();

            element.find("textarea").on("ckeditor:ready", function () {
                done();
            })
        });

    });

    it("toolbar should have all items", function() {
        var ck = element.find(".ck.ck-toolbar__items");
        expect(ck[0].children.length).toBe( testScope.richTextFullToolbar.toolbar.items.length );
    });

    it("editor should be updated when model changes", function (done) {
        element.find("textarea").on("ckeditor:editorupdated", function (event, data) {
            if (data.value == testScope.data) {
                setTimeout(function () {
                    var ck = element.find(".ck.ck-content.ck-editor__editable");
                    expect(ck[0].innerHTML).toBe(testScope.data);
                    done();
                },0)
            }
        });
        testScope.data = "<p>Changed</p>";
    });

    it("adding image should appear on editor in div wrapper", function (done) {
        testScope.data = "<p> a test</p><img src='https://via.placeholder.com/150' alt='test' class='' />";
        element.find("textarea").on("ckeditor:editorupdated", function (event, data) {
            if (data.value == testScope.data) {
                setTimeout(function () {
                    var ck = element.find(".ck.ck-content.ck-editor__editable");
                    var img = ck.find('img');
                    expect(img.length).toBe(1);
                    expect(img[0].parentNode.tagName).toBe("DIV")
                    done();
                },0)
            }
        });
    });

    it("model should be updated when user adds content", function (done) {
        var text = "model updated",
            expectedHtml = "<p>" + text + "Test</p>";
        addEditorToPage(element);

        element.find("textarea").on("ckeditor:modelupdated", function (event, data) {
            if(data.value == expectedHtml) {
                setTimeout(function () {
                    expect(testScope.data).toBe(expectedHtml);
                    done();
                }, 0);
            }
        });

        setTimeout(function () {
            var editor = element.find(".ck.ck-content.ck-editor__editable:last");

            editor = editor[0];

            editor.dispatchEvent( new window.InputEvent( 'beforeinput', {
                bubbles: true,
                cancelable: true,
                inputType: 'insertText',
                data: text,
                targetRanges: [new StaticRange({ startContainer: editor, startOffset: 0, endContainer: editor, endOffset: 0 })]
            } ) );

        },0);
    });


    function addEditorToPage(editor) {
        var body = angular.element(document).find("body");
        editor.appendTo(body);
    }

    function isFirefox() {
        return window.navigator.userAgent.indexOf("Firefox") >= 0
    }

    it("toolbar should have insert table button", function () {
        var toolbar = element.find(".ck.ck-toolbar__items");

        expect(testScope.richTextFullToolbar.toolbar.items)
            .toContain('insertTable');

        expect(toolbar.find('button[data-cke-tooltip-text="Insert table"]').length)
            .toBe(1);
    });

    it("table content should appear in editor when model changes", function (done) {
        var tableHtml =
            "<figure class='table'>" +
            "<table><tbody>" +
            "<tr><td>Species</td><td>Habitat</td></tr>" +
            "<tr><td>Species A</td><td>Woodland</td></tr>" +
            "</tbody></table>" +
            "</figure>";

        setTimeout(function () {
            element.find("textarea").on("ckeditor:editorupdated", function (event, data) {
                if (data.value === tableHtml) {
                    setTimeout(function () {
                        var ck = element.find(".ck.ck-content.ck-editor__editable");
                        var table = ck.find("table");

                        expect(table.length).toBe(1);
                        expect(table.find("tr").length).toBe(2);
                        expect(table.find("td").length).toBe(4);
                        expect(table.find("td").eq(0).text()).toBe("Species");
                        expect(table.find("td").eq(3).text()).toBe("Woodland");

                        done();
                    }, 0);
                }
            });

            testScope.data = tableHtml;
            testScope.$digest();
        }, 0);
    });

    it("should configure table properties, cell properties and captions", function () {
        var config = testScope.richTextFullToolbar;

        expect(config.plugins).toContain(CKEDITOR.TableProperties);
        expect(config.plugins).toContain(CKEDITOR.TableCellProperties);
        expect(config.plugins).toContain(CKEDITOR.TableCaption);

        expect(config.table.contentToolbar).toContain('tableProperties');
        expect(config.table.contentToolbar).toContain('tableCellProperties');
        expect(config.table.contentToolbar).toContain('toggleTableCaption');
    });

    it("should render table properties, cell properties and captions", function (done) {
        var tableHtml =
            '<figure class="table" style="width:75%;">' +
            '<table style="background-color:#00ff00;">' +
            '<tbody>' +
            '<tr>' +
            '<td style="text-align:center;">Species</td>' +
            '<td>Habitat</td>' +
            '</tr>' +
            '<tr><td>Species A</td><td>Woodland</td></tr>' +
            '</tbody>' +
            '</table>' +
            '<figcaption>Species information</figcaption>' +
            '</figure>';

        setTimeout(function () {
            element.find("textarea").on("ckeditor:editorupdated", function (event, data) {
                if (data.value === tableHtml) {
                    setTimeout(function () {
                        var ck = element.find(".ck.ck-content.ck-editor__editable");
                        var figure = ck.find("figure.table");
                        var table = figure.find("table");
                        var caption = figure.find("figcaption");
                        var cell = table.find("td").eq(0);

                        expect(figure.length).toBe(1);
                        expect(table.length).toBe(1);
                        expect(caption.length).toBe(1);
                        expect(caption.text()).toBe("Species information");

                        expect(figure[0].style.width).toBe("75%");
                        expect(table[0].style.backgroundColor).toBe("rgb(0, 255, 0)");
                        expect(cell[0].style.textAlign).toBe("center");

                        done();
                    }, 0);
                }
            });

            testScope.data = tableHtml;
            testScope.$digest();
        }, 0);
    });

});