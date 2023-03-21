jQuery(function ($) {
        var canceled = false;
        var last_index = null;
        var image_data_cache_container = [];
        $.validator.setDefaults({
            ignore: []
        });


        $('#lpagery_columnnamesubmit').on('click', function () {
            var fields = $("#lpagery_page_generation_grid").jsGrid("option", "fields");
            var columnTitle = $('#lpagery_columnname').val();
            fields.splice(fields.length - 1, 0, {"type": "text", "name": columnTitle})
            $("#lpagery_page_generation_grid").jsGrid("option", "fields", fields)
        })

        function start_creation() {
            canceled = false;
            $.lpageryToggleRotating($('#lpagery_accept'), true);
            var data = $("#lpagery_page_generation_grid").jsGrid("option", "data");

            createPage(data, 0)
        }

        $('#lpagery_accept').on('click', function () {
            if (!not_found_images_exist()) {
                start_creation();
            }
        })

        function not_found_images_exist() {
            let not_found_images = $("#lpagery_page_generation_grid").find("img.lpagery_img_not_found").length;
            if (not_found_images > 0) {
                $('#lpagery_img_not_found_count').text(not_found_images)
                $('#lpagery_img_not_found_modal').lpagery_modal({
                    closeExisting: false,
                    showClose: false
                });
                return true;
            }
            return false;
        }

        $('#lpagery_accept_img_not_found').on('click', function () {
            $.lpagery_modal.close();
            start_creation();
        })

        $('#lpagery_cancel_img_not_found').on('click', function () {
            $.lpagery_modal.close();
        })

    function prepare_data_element(element) {
        let filtered_element = {};
        for (const [key, value] of Object.entries(element)) {
            let filtered_key = String(key).replaceAll("\u2024", ".")
            filtered_key = filtered_key.replace(/(\r\n|\n|\r)/gm, "");
            let filtered_value = String(value).replace(/(\r\n|\n|\r)/gm, "");
            filtered_value = encodeURI(filtered_value);
            filtered_element[filtered_key] = filtered_value;
        }
        return (filtered_element);
    }

    function prepare_grid_data(fields, element) {
            fields.forEach(field => {
                if (!element[field.name]) {
                    element[field.name] = ""
                }
            })

        return prepare_data_element(element);
    }

        function createPage(data, index) {
            if (canceled) {
                return false;
            }

            var fields = $("#lpagery_page_generation_grid").jsGrid("option", "fields");

            let element = data[index];
            let jsonString = JSON.stringify(prepare_grid_data(fields, element));

            var ajaxData = {
                "action": 'lpagery_create_posts',
                "data": jsonString,
                "categories": $('#lpagery_categories').val(),
                "tags": $('#lpagery_tags').val(),
                "templatePath": $('#lpagery_template_path').val(),
                "parent_path": $('#lpagery_parent_path').val(),
                "slug": $('#lpagery_slug').val(),
                "status": $('#lpagery_post_status').val(),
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

                    $('#lpagery_pagestatus').html("Created <b>" + index + "</b> of <b>" + data.length + "</b> Pages")
                    if (index === (data.length - 1) || (($("#lpagery_preview-mode").is(':checked')))) {
                        uploadFinished()
                        var ajaxDataPostType = {
                            "action": 'lpagery_get_post_type',
                            "post_id": $('#lpagery_template_path').val(),
                            "_ajax_nonce": lpagery_ajax_object_modal.nonce
                        };
                        jQuery.ajax({
                            "method": "get",
                            "url": lpagery_ajax_object_modal.ajax_url,
                            "data": ajaxDataPostType,
                            "success": function (response) {
                                $('#lpagery_created_page_link').prop('href', 'edit.php?post_type=' + response + '&orderby=date&order=desc')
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
            $('#lpagery_pagestatus').hide()
            $('#lpagery_error-area').hide();
            $.lpageryToggleRotating($('#lpagery_accept'), false);
            $('#lpagery_fadeout').fadeTo(700, 0.2);
            $(".check-center").hide();
            $('.check-center').show();
            $('#lpagery_fadeout').css({pointerEvents: "none"})
        }

        $('#lpagery_closeModal a').on('click', function () {
            $.lpagery_modal.close();
        });

        $('#lpagery_cancel').on('click', function (e) {
            canceled = true;
            $.lpagery_modal.close();
        })

        $.lpageryGetHeaders = function getHeaders(headers) {
            headers.push("lpagery_row_id")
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
            var image_processing_enabled = parsed.image_processing;

            function get_image_url_data(header_value, data) {
                if(data) {
                    console.log(data);
                    data = data.map(element => prepare_data_element(element))
                }
                var ajaxData = {
                    "action": 'lpagery_get_image_urls',
                    "header_name": encodeURIComponent(header_value),
                    "data": JSON.stringify(data),
                    "_ajax_nonce": lpagery_ajax_object_modal.nonce
                };
                var response = jQuery.ajax({
                    "method": "post",
                    "url": lpagery_ajax_object_modal.ajax_url,
                    "data": ajaxData,
                    async: false,
                }).responseText;
                return JSON.parse(response);
            }

            return headers.map(headerValue => {
                headerValue = headerValue.replace(/(\r\n|\n|\r)/gm, "");
                if (!lpagery_ajax_object_modal.is_free_plan && lpagery_ajax_object_modal.is_extended_plan && image_processing_enabled) {
                    if (isImageColumn(headerValue)) {
                        let replaced_header_value = headerValue.replaceAll(".", "\u2024")
                        return {
                            "name": replaced_header_value,
                            "sorting": false,
                            headerTemplate: function () {
                                let image_data = get_image_url_data(headerValue);
                                let first_result = image_data[0];
                                let url = first_result.url;
                                if (url) {
                                    return $('<img  src="' + url + '" alt="image" "width="42" height="42" title="' + headerValue + '">')
                                } else {
                                    let not_found_imd = lpagery_ajax_object_modal.plugin_dir + "/../assets/img/image-not-found-icon.png"
                                    return $('<img class="lpagery_img_not_found" src="' + not_found_imd + '" alt="image" "width="42" height="42" title="No image with name ' + headerValue + ' found">')
                                }

                            },
                            "type": "text",

                            itemTemplate: function (value, row_item) {
                                let lpagery_row_id = row_item.lpagery_row_id;
                                let image_data_cache = image_data_cache_container[headerValue]
                                if (image_data_cache == null || image_data_cache.length === 0) {
                                    let data = $("#lpagery_page_generation_grid").jsGrid("option", "data");
                                    let prepared_data = data.map(element => prepare_grid_data(headers, element));
                                    image_data_cache = get_image_url_data(headerValue, (prepared_data));
                                    image_data_cache_container[headerValue] = image_data_cache;
                                }
                                let image_data;
                                let cached_image_value = image_data_cache_container[headerValue].find(element => element.lpagery_row_id == lpagery_row_id);

                                if (cached_image_value == null) {
                                    let prepareGridData = prepare_grid_data(headers, row_item);
                                    image_data = get_image_url_data(headerValue, [prepareGridData])[0]
                                    image_data_cache_container[headerValue].push(image_data)

                                } else {
                                    image_data = cached_image_value;
                                }

                                if (!image_data.url) {
                                    let not_found_imd = lpagery_ajax_object_modal.plugin_dir + "/../assets/img/image-not-found-icon.png"
                                    return '<img class="lpagery_img_not_found" style="opacity: 0.4" src="' + not_found_imd + '" alt="image" "width="42" height="42">'
                                }

                                if (headers.some(it => value.toLowerCase().includes("{" + it.toLowerCase() + "}"))) {
                                    if (image_data.image_exists) {
                                        return '<div class="lpagery-badge-container">\n' +
                                            '        <a href="#">\n' +
                                            '            <span class="lpagery-badge"><i class="fa-solid fa-file" style=" color: #3242D7DB;" title="An image with the name ' + image_data.file_name + ' already exists in your media library. The existing image will be used"></i></span>\n' +
                                            '            <img src="' + image_data.url + '"  alt="" "width="42" height="42"/>\n' +
                                            '        </a>\n' +
                                            '    </div>'
                                    } else {
                                        return '<div class="lpagery-badge-container">\n' +
                                            '        <a href="#">\n' +
                                            '            <span class="lpagery-badge"><i class="fa-solid fa-copy" style=" color: #3242D7DB;" title="This image will be copied and placed to your media library having the name ' + image_data.file_name + '. The metadata of the image will be replaced accordingly to the defined placeholders"></i></span>\n' +
                                            '            <img src="' + image_data.url + '"  alt="" "width="42" height="42"/>\n' +
                                            '        </a>\n' +
                                            '    </div>'

                                    }
                                }
                                return '<img src="' + image_data.url + '" alt="image" "width="42" height="42" style="margin-top:18px">'
                            }
                        }
                    }
                }
                if (headerValue === "lpagery_row_id") {
                    return {
                        "name": "lpagery_row_id",
                        "visible": false,

                        "type": "text",
                        insertTemplate: function () {
                            let data = $("#lpagery_page_generation_grid").jsGrid("option", "data");

                            var $result = jsGrid.fields.text.prototype.insertTemplate.call(this); // original input

                            if (last_index == null) {
                                last_index = data.length;
                            } else {
                                last_index++;
                            }
                            $result.val(last_index);

                            return $result;
                        }
                    }

                }
                return {
                    "name": (headerValue.replaceAll(".", "\u2024")),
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
            image_data_cache_container = [];
            let row_index = 0;
            data = data.map(element => {
                Object.keys(element).forEach(key => {
                    if(key.includes(".")) {
                        let replaced_key = (key.replaceAll(".", "\u2024"))
                        let tmp = element[key]
                        delete element[key]
                        element[replaced_key] = tmp;
                    }
                })
                element.lpagery_row_id = row_index
                row_index++;
                return element
            });
            console.log(data);
            $('#lpagery_fadeout').css({pointerEvents: ""})

            $('#lpagery_error-area').hide();
            $('#lpagery_pagestatus').html('');
            $('#lpagery_pagestatus').show()

            $(".check-center").hide();
            $('#lpagery_fadeout').css('opacity', '')
            $.lpageryToggleRotating($('#lpagery_next'), false)
            $.lpageryToggleRotating($('#lpagery_accept'), false)

            if (!lpagery_ajax_object_modal.is_free_plan) {
                headersFields.push({type: "control"});
            }

            $("#lpagery_page_generation_grid").jsGrid({
                    width: "100%",
                    height: "450px",

                    inserting: !lpagery_ajax_object_modal.is_free_plan,
                    editing: !lpagery_ajax_object_modal.is_free_plan,
                    sorting: true,
                    paging: false,
                    selecting: true,
                    confirmDeleting: false,
                    data: data,
                    onItemUpdating: function () {
                        image_data_cache_container = [];
                    },

                    fields: headersFields
                }
            );


            $('#lpagery_confirmModal').lpagery_modal({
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
                        element: document.querySelector('#lpagery_page_generation_grid'),
                        title: 'Check all pages that will be created',
                        intro: 'Every row represents one created page. In the first row you can see all placeholders that are created and can be used on your page',
                        position: 'bottom',

                    },

                        {

                            element: document.querySelector('#lpagery_accept'),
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
            $('#lpagery_pagestatus').hide();
            $('#lpagery_error-area').show();
            $.lpageryToggleRotating($('#lpagery_accept'), false);
            canceled = true;
            let errorsString = errors.map(s => '\n' + s).toString();
            $('#lpagery_error-content').html(errorsString)
        }

        function isImageColumn(name) {
            return ['.png', '.jpg', '.jpeg', '.heic', '.gif', '.svg', '.webp'].some(ending => name.endsWith(ending))
        }

    }
)