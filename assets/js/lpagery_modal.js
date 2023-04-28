jQuery(function ($) {
        var canceled = false;
        var finished = false;
        var last_index = null;
        var image_data_cache_container = [];
        const retry_values = new Map();
        var ram_protection_ignored = false;

        retry_values.set(1, 2000);
        retry_values.set(2, 5000);
        retry_values.set(3, 10000);
        retry_values.set(4, 15000);
        retry_values.set(5, 20000);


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
            $('#lpagery_pagestatus').show();
            $('#lpagery_error-area').hide();
            $('#lpagery_pause_error').hide()
            $('#lpagery_ignore_ram_protection').hide()
            var data = $("#lpagery_page_generation_grid").jsGrid("option", "data");
            wait_for_ram_if_needed().then(value => createPage(data, 0))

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

        function createPage(data, index, retry_count) {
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
                "error": function (response, textStatus) {
                    if (!retry_count) {
                        retry_count = 1
                    }

                    if (retry_values.get(retry_count)) {
                        let retry_millis = retry_values.get(retry_count)
                        $('#lpagery_pause_error').html("Page creation failed with status code " + response.status + ". Retry attempt " + retry_count + "/" + retry_values.size)
                        $('#lpagery_pause_error').show()
                        setTimeout(function () {
                            retry_count++
                            createPage(data, index, retry_count)
                        }, retry_millis)

                    } else {
                        console.error(response)
                        console.error(response.responseText)
                        onError("Status : " + textStatus + " " + response.status, response.responseText);
                    }

                },
                "success": function (response) {
                    let parsed;
                    $('#lpagery_pause_error').hide()
                    try {
                        parsed = JSON.parse(response)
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
                    if (index > 0 && index % 50 === 0) {
                        $('#lpagery_pause').show()
                        setTimeout(function () {
                            createPage(data, ++index);
                        }, 5000)
                    } else {
                        $('#lpagery_pause').hide()
                        wait_for_ram_if_needed(parsed.used_memory).then(function () {
                            createPage(data, ++index);
                        })
                    }

                }

            })

        }

        function wait_for_ram_if_needed(used_memory) {

            const USAGE_PERCENT_THRESHOLD = 85;
            const USAGE_PERCENT_THRESHOLD_RETRY = 75;
            if (used_memory) {
                if (canceled || finished  || ram_protection_ignored || used_memory.percent < USAGE_PERCENT_THRESHOLD) {
                    refresh_ram_info(used_memory, false);
                    return Promise.resolve();
                }
                refresh_ram_info(used_memory, true);
            }


            var ajaxData = {
                "action": 'lpagery_get_ram_usage',
                "_ajax_nonce": lpagery_ajax_object_modal.nonce
            };

            return new Promise(function (resolve, reject) {
                jQuery.ajax({
                    "method": "get",
                    "url": lpagery_ajax_object_modal.ajax_url,
                    "data": ajaxData
                }).done(function (response) {
                    let ram_info = JSON.parse(response);
                    if (ram_info.percent > USAGE_PERCENT_THRESHOLD_RETRY && !ram_protection_ignored) {
                        refresh_ram_info(ram_info, true);
                        setTimeout(function () {
                            resolve(wait_for_ram_if_needed(ram_info));
                        }, 1000);
                    } else {
                        refresh_ram_info(ram_info, false);
                        resolve();
                    }
                }).fail(function (jqXHR, textStatus, errorThrown) {
                    reject(errorThrown);
                });
            });
        }


        function refresh_ram_info(memory_data, exceeded) {
            if (!memory_data.limit || memory_data.limit <= 0) {
                $('#lpagery_ram_status').hide()
                return
            }
            $('#lpagery_ram_status').show()
            let ram_status_value = "Allocated Memory: <br>" +
                memory_data.pretty_usage + "/" +
                memory_data.pretty_limit + " (" +
                memory_data.percent + "%)"
            if (exceeded && !ram_protection_ignored) {
                $('#lpagery_ignore_ram_protection').show()
                ram_status_value += " <br> Waiting for more memory to be deallocated.<br> " +
                    "If this message persists, consider deactivating plugins which can cause high memory usage or increase memory on this wordpress installation.<br>" +
                    "This can be done with changing the WP_MAX_MEMORY_LIMIT setting. If the error is still appearing, please speak to your hosting provider.<br> <br> You can proceed the creation in clicking the button below. (Not recommended)";
            }

            $('#lpagery_ram_status').html(ram_status_value)
        }

        $('#lpagery_ignore_ram_protection').on('click', function () {
            ram_protection_ignored = true;
            $(this).hide();
        })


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
                if (data) {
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
                    if (key.includes(".")) {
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
            $('#lpagery_fadeout').css({pointerEvents: ""})
            ram_protection_ignored = false;

            $('#lpagery_error-area').hide();
            $('#lpagery_pagestatus').html('');
            $('#lpagery_pagestatus').show()
            $('#lpagery_ram_status').html('');
            $('#lpagery_ram_status').hide();
            $('#lpagery_pause').hide()
            $('#lpagery_pause_error').hide()
            $('#lpagery_ignore_ram_protection').hide()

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