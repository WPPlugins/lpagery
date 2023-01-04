jQuery(function ($) {
        var canceled = false;
        $.validator.setDefaults({
            ignore: []
        });


        $('#columnnamesubmit').on('click', function () {
            var fields = $("#page_generation_grid").jsGrid("option", "fields");
            var columnTitle = $('#columnname').val();
            fields.splice(fields.length - 1, 0, {"type": "text", "name": columnTitle})
            $("#page_generation_grid").jsGrid("option", "fields", fields)
        })

        function start_creation() {
            canceled = false;
            $.lpageryToggleRotating($('#accept'), true);
            var data = $("#page_generation_grid").jsGrid("option", "data");

            createPage(data, 0)
        }

        $('#accept').on('click', function () {
            if (!not_found_images_exist()) {
                start_creation();
            }
        })

        function not_found_images_exist() {
            let not_found_images = $("#page_generation_grid").find("img.lpagery_img_not_found").length;
            if (not_found_images > 0) {
                $('#img_not_found_count').text(not_found_images)
                $('#img_not_found_modal').modal({
                    closeExisting: false
                });
                return true;
            }
            return false;
        }

        $('#accept_img_not_found').on('click', function () {
            $.modal.close();
            start_creation();
        })

        $('#cancel_img_not_found').on('click', function () {
            $.modal.close();
        })

        function createPage(data, index) {
            if (canceled) {
                return false;
            }

            var fields = $("#page_generation_grid").jsGrid("option", "fields");

            let element = data[index];

            fields.forEach(field => {
                if (!element[field.name]) {
                    element[field.name] = ""
                }
            })
            let filtered_element = {};

            for (const [key, value] of Object.entries(element)) {
                let filtered_key = String(key).replace(/(\r\n|\n|\r)/gm, "");
                let filtered_value = String(value).replace(/(\r\n|\n|\r)/gm, "");
                filtered_value = encodeURI(filtered_value);
                filtered_element[filtered_key] = filtered_value;
            }
            let jsonString = JSON.stringify(filtered_element);

            var ajaxData = {
                "action": 'lpagery_create_posts',
                "data": jsonString,
                "categories": $('#categories').val(),
                "tags": $('#tags').val(),
                "templatePath": $('#template_path').val(),
                "parent_path": $('#parent_path').val(),
                "slug": $('#slug').val(),
                "status": $('#post_status').val(),
                "_ajax_nonce": lpagery_ajax_object_modal.nonce
            };

            jQuery.ajax({
                "method": "post",
                "url": lpagery_ajax_object_modal.ajax_url,
                "data": ajaxData,
                "error": function (response) {
                    console.error(response)
                    console.error(response.responseText)
                    onError(response.responseText);
                },
                "success": function (response) {
                    try {
                        let parsed = JSON.parse(response)
                        if (!parsed.success) {
                            console.error(parsed.exception)
                            onError(parsed.exception);
                            return;
                        }
                    } catch (e) {
                        console.error(e)
                        console.error(response)
                        onError(e, response);
                        return;
                    }

                    $('#pagestatus').html("Created <b>" + index + "</b> of <b>" + data.length + "</b> Pages")
                    if (index === (data.length - 1) || (($("#preview-mode").is(':checked')))) {
                        uploadFinished()
                        var ajaxDataPostType = {
                            "action": 'lpagery_get_post_type',
                            "post_id": $('#template_path').val(),
                            "_ajax_nonce": lpagery_ajax_object_modal.nonce
                        };
                        jQuery.ajax({
                            "method": "get",
                            "url": lpagery_ajax_object_modal.ajax_url,
                            "data": ajaxDataPostType,
                            "success": function (response) {
                                $('#created_page_link').prop('href', 'edit.php?post_type=' + response + '&orderby=date&order=desc')
                            }
                        });
                        return;
                    }

                    createPage(data, ++index);
                    }

            })


        }


        function uploadFinished() {
            finished = true;
            $('#pagestatus').hide()
            $('#error-area').hide();
            $.lpageryToggleRotating($('#accept'), false);
            jQuery('#fadeout').fadeTo(700, 0.2);
            $(".check-center").hide();
            $('.check-center').show();
            jQuery('#fadeout').css({pointerEvents: "none"})
        }

        $('#closeModal a').on('click', function () {
            $.modal.close();
        });

        $('#cancel').on('click', function (e) {
            canceled = true;
            $.modal.close();
        })

        $.lpageryGetHeaders = function getHeaders(headers) {
            var settings_payload = {
                'action': 'lpagery_get_settings',
                "_ajax_nonce": lpagery_ajax_object_settings.nonce
            }
            var responseText = jQuery.ajax({
                "method": "get",
                "url": lpagery_ajax_object_settings.ajax_url,
                "data": settings_payload,
                async: false
            }).responseText;

            var parsed = JSON.parse(responseText);
            //var image_processing_enabled = parsed.image_processing;
            return headers.map(headerValue => {
                /*if (!lpagery_ajax_object_modal.is_free_plan && lpagery_ajax_object_modal.is_extended_plan && image_processing_enabled) {
                    if (headerValue.startsWith("img_")) {
                        return {
                            "name": headerValue,
                            "type": "text",
                            itemTemplate: function (value, item) {
                                var ajaxData = {
                                    "action": 'lpagery_get_image_url',
                                    "name": encodeURIComponent(value),
                                    "_ajax_nonce": lpagery_ajax_object_modal.nonce
                                };
                                var response_text = jQuery.ajax({
                                    "method": "get",
                                    "url": lpagery_ajax_object_modal.ajax_url,
                                    "data": ajaxData,
                                    async: false,
                                }).responseText;

                                if (response_text === "") {
                                    let not_found_imd = lpagery_ajax_object_modal.plugin_dir + "/../assets/img/image-not-found-icon.png"
                                    return '<img class="lpagery_img_not_found" style="opacity: 0.4" src="' + not_found_imd + '" alt="image" "width="42" height="42">'
                                }

                                if (headers.some(it => value.toLowerCase().includes("{" + it.toLowerCase() + "}"))) {
                                    return '<div class="lpagery-badge-container">\n' +
                                        '        <a href="#">\n' +
                                        '            <span class="lpagery-badge"><i class="fa-solid fa-copy" style=" color: #3242D7DB;" title="This image will be copied and placed to your media library with the according placeholders"></i></span>\n' +
                                        '            <img src="' + response_text + '"  alt="" "width="42" height="42"/>\n' +
                                        '        </a>\n' +
                                        '    </div>'
                                }
                                return '<img src="' + response_text + '" alt="image" "width="42" height="42">'
                            }
                        }
                    }
                }*/
                return {
                    "name": headerValue,
                    "type": "text"
                }
            });
        }


        $.lpageryToggleRotating = function toggleRotating(element, rotate) {
            if (rotate) {
                element.addClass('button--loading').prop("disabled", true);
            } else {
                element.removeClass('button--loading').prop("disabled", false);
            }
        }

        $.lpageryToggleEnabled = function toggleEnabled(element, enabled) {
            element.prop("disabled", !enabled);
        }

        $.lpageryShowModal = function showModal(headersFields, data) {
            jQuery('#fadeout').css({pointerEvents: ""})

            $('#error-area').hide();
            $('#pagestatus').html('');
            $('#pagestatus').show()

            $(".check-center").hide();
            $('#fadeout').css('opacity', '')
            $.lpageryToggleRotating($('#next'), false)
            $.lpageryToggleRotating($('#accept'), false)

            if (!lpagery_ajax_object_modal.is_free_plan) {
                headersFields.push({type: "control"});
            }

            $("#page_generation_grid").jsGrid({
                width: "100%",
                height: "400px",

                inserting: !lpagery_ajax_object_modal.is_free_plan,
                editing: !lpagery_ajax_object_modal.is_free_plan,
                sorting: true,
                paging: false,
                selecting: true,
                confirmDeleting: false,
                data: data,

                fields: headersFields
            });


            $('#confirmModal').modal({
                escapeClose: false,
                clickClose: false,
                showClose: false
            });
            // hier walkthrough
            var lpageryIntroShowed = localStorage.getItem('lpagery_modal_intro_showed');
            if (!lpageryIntroShowed && window.location.href.includes("lpagery")) {
                introJs().setOptions({
                    disableInteraction: true,
                    showProgress: true,
                    showBullets: false,

                    steps: [{
                        element: document.querySelector('#page_generation_grid'),
                        title: 'Check all pages that will be created',
                        intro: 'Every row represents one created page. In the first row you can see all placeholders that are created and can be used on your page',
                        position: 'bottom',

                    },

                        {

                            element: document.querySelector('#accept'),
                            title: 'Create the pages',
                            intro: 'When you are done with any adjustments, click the button and all pages will be created',
                            position: 'bottom',

                        }

                    ]
                }).start();
                localStorage.setItem('lpagery_modal_intro_showed', true);
            }
        }

        function onError(...errors) {
            $('#pagestatus').hide();
            $('#error-area').show();
            $.lpageryToggleRotating($('#accept'), false);
            canceled = true;
            let errorsString = errors.map(s => '\n' + s).toString();
            $('#error-content').html(errorsString)


        }


    }
)