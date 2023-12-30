jQuery(function ($) {
        var canceled = false;
        var finished = false;
        let created = 0;
        let updated = 0;
        let update_mode = false;
        let process_id;
        var last_index = null;
        var image_data_cache_container = [];
        var parent_post_cache_container = [];
        var author_cache_container = [];
        var lpagery_id_cache_container = [];
        var categories_cache_container = [];
        var tags_cache_container = [];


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

        async function start_creation() {
            $.lpageryToggleRotating($('#lpagery_accept'), true);
            if ($.lpagery_save_pending_grid_data) {
                $.lpagery_save_pending_grid_data($("#lpagery_page_generation_grid"))
            }
            $('#lpagery_pagestatus').show();
            $('#lpagery_error-area').hide();
            $('#lpagery_pause_error').hide()
            $('#lpagery_ignore_ram_protection').hide()
            $('#lpagery_page_generation_grid').css({pointerEvents: "none"})
            $('#lpagery_preview-mode').css({pointerEvents: "none"})
            let response_data = upsert_lpagery_process();
            if (!update_mode) {
                process_id = response_data.process_id
            }

            canceled = false;

            var data = $("#lpagery_page_generation_grid").jsGrid("option", "data");

            $('#lpagery_pagestatus_create').html("Created: <b>0</b>")
            $('#lpagery_pagestatus_update').html("Updated: <b>0</b>")

            let length = data.length;


            for (let index in data) {
                if (canceled) {
                    break;
                }

                let element = data[index];
                if (index > 0 && index % 200 === 0) {
                    $('#lpagery_pause').show()
                    await new Promise(resolve => setTimeout(resolve, 7000));
                }

                $('#lpagery_pause').hide()
                let result = await createPage(element, index + 1, process_id, null, length);
                if ((($("#lpagery_preview-mode").is(':checked')))) {
                    break;
                }

                await wait_for_ram_if_needed(result.used_memory, false)
            }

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
                    let url = "";
                    url = 'edit.php?post_type=' + response + '&lpagery_process=' + process_id + '&orderby=modified&order=desc&lang=all'
                    $('#lpagery_created_page_link').prop('href', url)
                }
            });


        }

        function upsert_lpagery_process() {
            var ajax_init_creation = {
                "action": 'lpagery_upsert_process',
                "purpose": $('#lpagery_process_purpose').val(),
                "post_id": $('#lpagery_template_path').val(),
                "id": process_id,
                "data": {
                    "categories": $('#lpagery_categories').val(),
                    "tags": $('#lpagery_tags').val(),
                    "parent_path": $('#lpagery_parent_path').val(),
                    "slug": $('#lpagery_slug').val(),
                    "status": $('#lpagery_post_status').val(),
                },

                "_ajax_nonce": lpagery_ajax_object_modal.nonce
            };
            let response = jQuery.ajax({
                "method": "post",
                "url": lpagery_ajax_object_modal.ajax_url,
                "data": ajax_init_creation,
                "async": false
            }).responseText;
            let response_data = JSON.parse(response);
            return response_data;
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

        function prepare_data_element(element, keys_to_remove_add) {
            let filtered_element = {};
            for (const [key, value] of Object.entries(element)) {
                let filtered_key = String(key).replaceAll("\u2024", ".")
                filtered_key = filtered_key.replace(/(\r\n|\n|\r)/gm, "");
                let filtered_value = String(value).replace(/(\r\n|\n|\r)/gm, "");
                filtered_value = encodeURI(filtered_value);
                filtered_element[filtered_key] = filtered_value;
            }
            let keys_to_remove = ["", "undefined", "lpagery_existing_post"];
            if (keys_to_remove_add) {
                keys_to_remove = keys_to_remove.concat(keys_to_remove_add)
            }
            Object.keys(filtered_element).forEach(key => {
                if (keys_to_remove.includes(key)) {
                    delete filtered_element[key];
                }
            })
            return (filtered_element);
        }

        function prepare_grid_data(fields, element, ...keys_to_remove_add) {
            fields.forEach(field => {
                if (!element[field.name]) {
                    element[field.name] = ""
                }
            })

            return prepare_data_element(element, keys_to_remove_add);
        }


        function createPage(element, index, process_id, retry_count, total_count) {
            if (canceled) {
                return false;
            }

            var fields = $("#lpagery_page_generation_grid").jsGrid("option", "fields");

            let prepared_data = prepare_grid_data(fields, element, "lpagery_row_id");
            let jsonString = JSON.stringify(prepared_data);

            var ajaxData = {
                "action": 'lpagery_create_posts',
                "data": jsonString,
                "categories": $('#lpagery_categories').val(),
                "tags": $('#lpagery_tags').val(),
                "templatePath": $('#lpagery_template_path').val(),
                "parent_path": $('#lpagery_parent_path').val(),
                "slug": $('#lpagery_slug').val(),
                "status": $('#lpagery_post_status').val(),
                "publish_timestamp": $('#lpagery_publish_date').val(),
                "process_id": process_id,
                "_ajax_nonce": lpagery_ajax_object_modal.nonce
            };

            return new Promise((resolve, reject) => {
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
                                createPage(element, index, process_id, retry_count, total_count)
                            }, retry_millis)

                        } else {
                            console.error(response)
                            console.error(response.responseText)
                            onError("Status : " + textStatus + " " + response.status, response.responseText);
                            reject();
                        }

                    },
                    "success": function (response) {
                        let parsed;
                        $('#lpagery_pause_error').hide()
                        try {
                            try {
                                parsed = JSON.parse(response)
                            } catch (e) {
                                const startIndex = response.indexOf('{');
                                const endIndex = response.lastIndexOf('}');

                                if (startIndex === -1 || endIndex === -1 || startIndex >= endIndex) {
                                    throw e; // No braces found or invalid order
                                }

                                response = response.slice(startIndex, endIndex + 1);
                                parsed = JSON.parse(response)
                            }

                            if (!parsed.success) {
                                console.error(parsed.exception)
                                onError(parsed.exception);
                                reject();
                                return;
                            }


                            if (parsed.mode === "created") {
                                created++;
                                $('#lpagery_pagestatus_create').html("Created: <b>" + created + " </b>")
                            }
                            if (parsed.mode === "updated") {
                                updated++;
                                $('#lpagery_pagestatus_update').html("Updated: <b>" + updated + " </b>")
                            }
                            let sum = created + updated;
                            $('#lpagery_pagestatus_total').html("Processed <b>" + sum + "</b> of <b>" + total_count + "</b> Pages")

                        } catch (e) {
                            console.error(e)
                            console.error(response)
                            onError(e, response);
                            reject();
                            return;
                        }
                        resolve(parsed);
                    }

                })
            });
        }

        function wait_for_ram_if_needed(used_memory, retry) {

            const USAGE_PERCENT_THRESHOLD = 85;
            const USAGE_PERCENT_THRESHOLD_RETRY = 75;

            if (used_memory && !retry) {
                if (canceled || finished || ram_protection_ignored || used_memory.percent < USAGE_PERCENT_THRESHOLD) {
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
                            resolve(wait_for_ram_if_needed(ram_info, true));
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
            if (!memory_data.limit || memory_data.limit <= 0 || !exceeded) {
                $('#lpagery_ram_status').hide()
                return
            }
            if (exceeded && !ram_protection_ignored) {
                $('#lpagery_ram_status').show()
                let ram_status_value = "Allocated Memory: <br>" +
                    memory_data.pretty_usage + "/" +
                    memory_data.pretty_limit + " (" +
                    memory_data.percent + "%)"

                $('#lpagery_ignore_ram_protection').show()
                ram_status_value += " <br> Waiting for more memory to be deallocated.<br> " +
                    "If this message persists, consider deactivating plugins which can cause high memory usage or increase memory on this wordpress installation.<br>" +
                    "This can be done with changing the WP_MAX_MEMORY_LIMIT setting. If the error is still appearing, please speak to your hosting provider.<br> <br> You can proceed the creation in clicking the button below. (Not recommended)";
                $('#lpagery_ram_status').html(ram_status_value)
            }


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
            $('.lpagery_fadeout').fadeTo(700, 0.2);
            $(".check-center").hide();
            $('.check-center').show();
            $('.lpagery_fadeout').css({pointerEvents: "none"})
        }

        $('#lpagery_closeModal a').on('click', function () {
            $.lpagery_modal.close();
        });

        $('#lpagery_cancel').on('click', function (e) {
            canceled = true;
            $.lpagery_modal.close();
        })


        $.lpageryGetHeaders = function getHeaders(headers) {
            headers = headers.map(oneHeader => {
                return oneHeader.replace(/(\r\n|\n|\r)/gm, "");
            })

            let lpagery_id_column = headers.find(value => value === "lpagery_id");
            if (lpagery_id_column) {
                let indexOf = headers.indexOf(lpagery_id_column);
                if (indexOf > -1) {
                    headers.splice(indexOf, 1);
                    headers.unshift(lpagery_id_column)
                }
            }
            let ignore_fields;
            $('#lpagery_max_placeholders_free').hide();
            $('#lpagery_max_placeholders_standard').hide();
            let allowedPlaceholders = JSON.parse(lpagery_ajax_object_modal.allowed_placeholders);
            if (allowedPlaceholders) {
                if (allowedPlaceholders.plan === "free") {
                    ignore_fields = allowedPlaceholders.placeholders
                    if (headers.slice(allowedPlaceholders.placeholders)) {
                        $('#lpagery_max_placeholders_free').show()
                    }
                } else if (allowedPlaceholders.plan === "standard") {
                    ignore_fields = allowedPlaceholders.placeholders
                    if (headers.slice(allowedPlaceholders.placeholders)) {
                        $('#lpagery_max_placeholders_standard').show()
                    }
                }
            }

            if (!headers.some(value => value === "lpagery_row_id")) {
                headers.push("lpagery_row_id")
            }
            var settings_payload = {
                'action': 'lpagery_get_settings',
                "_ajax_nonce": lpagery_ajax_object_modal.nonce
            }
            var responseText = jQuery.ajax({
                "method": "get",
                "url": lpagery_ajax_object_modal.ajax_url,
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

            let count = 0;
            return headers.map(headerValue => {
                    if (!lpagery_ajax_object_modal.is_free_plan && lpagery_ajax_object_modal.is_extended_plan) {
                        if (isImageColumn(headerValue)) {
                            if (image_processing_enabled) {
                                let replaced_header_value = headerValue.replaceAll(".", "\u2024")
                                return {
                                    "name": replaced_header_value,
                                    "sorting": false,
                                    headerTemplate: function () {
                                        let image_data = get_image_url_data(headerValue);
                                        let first_result = image_data[0];
                                        if (first_result && first_result.url) {
                                            var url = first_result.url;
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
                                        if (!value) {
                                            value = row_item[headerValue]

                                        }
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
                            } else {
                                Toastify({
                                    text: 'It looks like you\'d like to use image processing. To get started, please enable it in your settings.',
                                    duration: 6000,
                                    close: true,
                                    gravity: "top", // `top` or `bottom`
                                    position: "center", // `left`, `center` or `right`
                                    style: {
                                        background: "linear-gradient(to right, #4f87b7, #73c4b6)",
                                    }
                                }).showToast();
                            }
                        }
                        if (headerValue === "lpagery_parent") {

                            return {
                                "name": "lpagery_parent",
                                "title": "Parent",
                                itemTemplate: function (value, item, test) {

                                    if (process_id < 0) {
                                        return "-";
                                    }
                                    if (parent_post_cache_container == null || parent_post_cache_container.length === 0) {
                                        parent_post_cache_container = get_parent_pages(headers);
                                    }

                                    let parent_post = parent_post_cache_container.find(element => element != null && element.lpagery_row_id === item.lpagery_row_id);
                                    var existing_post_container = $("<div>");
                                    if (parent_post == null) {
                                        existing_post_container.append("-");
                                    } else {
                                        existing_post_container = $("<a target='_blank'>").attr("href", parent_post.post.permalink).text(parent_post.post.title);
                                    }

                                    return existing_post_container;
                                }
                            }
                        }
                        if (headerValue === "lpagery_author") {

                            return {
                                "name": "lpagery_author",
                                "title": "Author",
                                itemTemplate: function (value, item, test) {

                                    if (process_id < 0) {
                                        return "-";
                                    }
                                    if (author_cache_container == null || author_cache_container.length === 0) {
                                        author_cache_container = get_authors(headers);
                                    }

                                    let rowElement = author_cache_container.find(element => element != null && element.lpagery_row_id === item.lpagery_row_id);
                                    var author_container = $("<div>");
                                    if (rowElement == null) {
                                        author_container.append("-");
                                    } else {
                                        author_container = $('<span>' + rowElement.author.name + "</span>")
                                    }

                                    return author_container;
                                }
                            }
                        }
                        if (headerValue === "lpagery_categories") {
                            return {
                                "name": "lpagery_categories",
                                "title": "Categories",
                                "width": "200px",
                                itemTemplate: function (value, item, test) {

                                    if (process_id < 0) {
                                        return "-";
                                    }
                                    if (categories_cache_container == null || categories_cache_container.length === 0) {
                                        categories_cache_container = get_hierarchical_categories(headers);
                                    }

                                    let rowElement = categories_cache_container.find(element => element != null && element.lpagery_row_id === item.lpagery_row_id);
                                    if (!rowElement) {
                                        return "-";
                                    }
                                    let hierarchicalCategories = rowElement.hierarchical_categories;

                                    var $ul = $('<ul>');
                                    $.each(hierarchicalCategories, function (index, category) {
                                        if (category && category.categories) {
                                            var categoryText = category.categories.join(' > ') + (!category.exists ? ' (+)' : '');
                                            var $li = $('<li>').text(categoryText);
                                            $ul.append($li);
                                        }
                                    });

                                    return $ul;
                                }
                            }
                        }
                        if (headerValue === "lpagery_tags") {
                            return {
                                "name": "lpagery_tags",
                                "title": "Tags",
                                itemTemplate: function (value, item, test) {

                                    if (process_id < 0) {
                                        return "-";
                                    }
                                    if (tags_cache_container == null || tags_cache_container.length === 0) {
                                        tags_cache_container = get_tags_exists_output(headers);
                                    }

                                    let rowElement = tags_cache_container.find(element => element != null && element.lpagery_row_id === item.lpagery_row_id);
                                    if (!rowElement) {
                                        return "-";
                                    }
                                    let tagOutput = rowElement.tags;

                                    var $ul = $('<ul>');
                                    $.each(tagOutput, function (index, tagElement) {
                                        if (tagElement) {
                                            var tagText = tagElement.tag + (!tagElement.exists ? ' (+)' : '');
                                            var $li = $('<li>').text(tagText);
                                            $ul.append($li);
                                        }
                                    });

                                    return $ul;
                                }
                            }
                        }
                        if (headerValue === "lpagery_status") {
                            return {
                                "name": "lpagery_status",
                                "title": "Status",
                                itemTemplate: function (value, item, test) {
                                    if (value) {
                                        if (["publish", "private", "draft", "future"].includes(value.toLowerCase())) {
                                            return value.toLowerCase()
                                        }
                                    }
                                    return "-"
                                }
                            }
                        }
                        if (headerValue === "lpagery_publish_date") {
                            return {
                                "name": "lpagery_publish_date",
                                "title": "Publish Date",
                                itemTemplate: function (value, item, test) {
                                    if (value) {
                                        const utcDate = new Date(value);
                                        if (utcDate) {
                                            return utcDate.toLocaleString();
                                        }
                                    }
                                    return "Invalid Input"
                                }
                            }
                        }
                    }
                    if (headerValue === "lpagery_fifu_url") {
                        return {
                            "name": "lpagery_fifu_url",
                            "title": "Featured Image Url",
                            itemTemplate: function (value, item, test) {
                                return $('<img alt="Featured Image" width="42" height="42" src="' + value + '">')
                            }
                        }
                    }
                    if (headerValue === "lpagery_fifu_alt") {
                        return {
                            "name": "lpagery_fifu_alt",
                            "title": "Featured Image Alt"
                        }
                    }
                    if (headerValue === "lpagery_id") {
                        return {
                            "name": "lpagery_id",
                            "type": "number",
                            "sorting": true,
                            "editing": false,
                            "visible": true
                        }
                    }
                    if (headerValue === "lpagery_row_id") {
                        return {
                            "name": "lpagery_row_id",
                            "visible": false,

                            "type": "number",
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

                    if (ignore_fields && count >= ignore_fields) {
                        return {
                            "name": (headerValue.replaceAll(".", "\u2024")),
                            "title": headerValue.length > 30 ? headerValue.substring(0, 30) + "..." : headerValue,
                            "type": "text",
                            headerTemplate: function () {
                                let pro_img = lpagery_ajax_object_modal.plugin_dir + "/../assets/img/pro.svg"
                                $('<p>' + headerValue + '</p>')
                                return $('<span>' + headerValue + '</span><img class="img-pro" src="' + pro_img + '" alt="image" "width="15" height="15" title="No image with name ' + headerValue + ' found">')

                            },
                            "ignore": true,
                            "css": "license-needed"
                        }
                    }

                    count++;
                    return {
                        "name": (headerValue.replaceAll(".", "\u2024")),
                        "title": headerValue.length > 30 ? headerValue.substring(0, 30) + "..." : headerValue,
                        "type": "text"
                    }
                }
            )
                ;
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

        function get_pages_to_be_updated(item) {
            let data = $("#lpagery_page_generation_grid").jsGrid("option", "data");

            let lpagery_ids;

            if (item != null) {
                lpagery_ids = [{
                    "lpagery_id": encodeURIComponent(item.lpagery_id),
                    "lpagery_row_id": item.lpagery_row_id
                }]
            } else {
                lpagery_ids = data.map(element => {
                        return {
                            "lpagery_id": encodeURIComponent(element.lpagery_id),
                            "lpagery_row_id": element.lpagery_row_id
                        }
                    }
                );
            }
            let ajaxData = {
                "action": 'lpagery_get_pages_by_lpagery_id',
                "lpagery_ids": JSON.stringify(lpagery_ids),
                "process_id": process_id,
                "_ajax_nonce": lpagery_ajax_object_modal.nonce
            };
            let response = jQuery.ajax({
                    "method": "post",
                    "url": lpagery_ajax_object_modal.ajax_url,
                    "data": ajaxData,
                    "async": false
                }
            ).responseText
            return JSON.parse(response);
        }

        function get_authors(headers) {
            let gridData = $("#lpagery_page_generation_grid").jsGrid("option", "data");
            let prepared_data = gridData.map(element => prepare_grid_data(headers, element));


            let ajaxData = {
                "action": 'lpagery_get_authors',
                "data": JSON.stringify(prepared_data),
                "_ajax_nonce": lpagery_ajax_object_modal.nonce
            };
            let response = jQuery.ajax({
                    "method": "post",
                    "url": lpagery_ajax_object_modal.ajax_url,
                    "data": ajaxData,
                    "async": false
                }
            ).responseText
            return JSON.parse(response);
        }


        function get_hierarchical_categories(headers) {
            let gridData = $("#lpagery_page_generation_grid").jsGrid("option", "data");
            let prepared_data = gridData.map(element => prepare_grid_data(headers, element));


            let ajaxData = {
                "action": 'lpagery_get_hierarchical_categories',
                "data": JSON.stringify(prepared_data),
                "_ajax_nonce": lpagery_ajax_object_modal.nonce
            };
            let response = jQuery.ajax({
                    "method": "post",
                    "url": lpagery_ajax_object_modal.ajax_url,
                    "data": ajaxData,
                    "async": false
                }
            ).responseText
            return JSON.parse(response);
        }

        function get_tags_exists_output(headers) {
            let gridData = $("#lpagery_page_generation_grid").jsGrid("option", "data");
            let prepared_data = gridData.map(element => prepare_grid_data(headers, element));


            let ajaxData = {
                "action": 'lpagery_generate_tag_exists_output',
                "data": JSON.stringify(prepared_data),
                "_ajax_nonce": lpagery_ajax_object_modal.nonce
            };
            let response = jQuery.ajax({
                    "method": "post",
                    "url": lpagery_ajax_object_modal.ajax_url,
                    "data": ajaxData,
                    "async": false
                }
            ).responseText
            return JSON.parse(response);
        }


        function get_parent_pages(headers) {
            let gridData = $("#lpagery_page_generation_grid").jsGrid("option", "data");
            let prepared_data = gridData.map(element => prepare_grid_data(headers, element));


            let ajaxData = {
                "action": 'lpagery_search_posts_by_slug',
                "data": JSON.stringify(prepared_data),
                "template_post_id": $('#lpagery_template_path').val(),
                "parent_post_id_dashboard": $('#lpagery_parent_path').val(),
                "_ajax_nonce": lpagery_ajax_object_modal.nonce
            };
            let response = jQuery.ajax({
                    "method": "post",
                    "url": lpagery_ajax_object_modal.ajax_url,
                    "data": ajaxData,
                    "async": false
                }
            ).responseText
            return JSON.parse(response);
        }

        function load_grid(data, headersFields) {

            created = 0;
            updated = 0;
            jQuery('.lpagery_fadeout').css({pointerEvents: ""})
            image_data_cache_container = [];
            parent_post_cache_container = [];
            lpagery_id_cache_container = [];
            author_cache_container = [];
            categories_cache_container = [];
            tags_cache_container = [];
            let row_index = 1;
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


            $('.lpagery_fadeout').css({pointerEvents: ""})
            ram_protection_ignored = false;

            $('#lpagery_error-area').hide();
            $('.lpagery_pagestatus').html('');
            $('.lpagery_pagestatus').show()
            $('#lpagery_ram_status').html('');
            $('#lpagery_ram_status').hide();
            $('#lpagery_pause').hide()
            $('#lpagery_pause_error').hide()
            $('#lpagery_ignore_ram_protection').hide()

            $(".check-center").hide();
            $('.lpagery_fadeout').css('opacity', '')
            $('#lpagery_page_generation_grid').css({pointerEvents: ""})
            $('#lpagery_preview-mode').css({pointerEvents: ""})
            $.lpageryToggleRotating($('#lpagery_next'), false)
            $.lpageryToggleRotating($('#lpagery_accept'), false)

            if (!lpagery_ajax_object_modal.is_free_plan) {
                let control_index = headersFields.findIndex(element => element.type === "control");

                if (control_index < 0) {
                    headersFields.push({type: "control"});
                }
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
                        lpagery_id_cache_container = [];
                    },
                    fields: headersFields
                }
            );

            let lpagery_id_index = headersFields.findIndex(element => element.name === "lpagery_id");
            let lpagery_existing_post_index = headersFields.findIndex(element => element.name === "lpagery_existing_post");

            if (lpagery_id_index >= 0 && lpagery_existing_post_index < 0) {
                let existing_post_column = {
                    "name": "lpagery_existing_post",
                    "visible": false,
                    "title": "Post to be updated",
                    itemTemplate: function (value, item, test) {

                        if (process_id < 0) {
                            return "-";
                        }
                        if (lpagery_id_cache_container == null || lpagery_id_cache_container.length === 0) {
                            lpagery_id_cache_container = get_pages_to_be_updated();
                        }
                        let page_to_be_updated = lpagery_id_cache_container.find(element => element.lpagery_row_id === item.lpagery_row_id);
                        var existing_post_container = $("<div>");
                        if (page_to_be_updated == null || page_to_be_updated.posts.length === 0) {
                            existing_post_container.append("-");
                        }
                        page_to_be_updated.posts.forEach(element => {
                            existing_post_container = (($("<a target='_blank'>").attr("href", element.permalink).text(element.title)));
                        })

                        return existing_post_container;
                    }

                }
                headersFields.splice(lpagery_id_index + 1, 0, existing_post_column);
                $("#lpagery_page_generation_grid").jsGrid("option", "fields", headersFields);

            }
            set_update_columns_visible();
        }

        function set_update_columns_visible() {
            $("#lpagery_page_generation_grid").jsGrid("fieldOption", "lpagery_id", "visible", update_mode);
            $("#lpagery_page_generation_grid").jsGrid("fieldOption", "lpagery_existing_post", "visible", update_mode);
        }

        $.lpageryShowModal = function showModal(headersFields, data) {
            $('#lpagery_input_not_unique').hide();
            let distinct_names = [...new Set(headersFields.map(obj => obj.name.toLowerCase()))];
            if (headersFields.length !== distinct_names.length) {
                $('#lpagery_input_not_unique').show();
                $.lpageryToggleRotating($('#lpagery_accept'), false);
                $.lpageryToggleRotating($('#lpagery_next'), false)
                return;
            }
            if ($(".lpagery-create-update-tabs").find(".active")[0].id === "lpagery_anchor_update") {
                update_mode = true
                $('#lpagery_update_post_hint').show()
                $('#lpagery_create_update_text_header').html("updated")
                $('#lpagery_create_update_text_button').html("Update")
                $('#lpagery_create_update_text_link').html("updated")
                $('#lpagery_create_update_text_preview').html("updated")


                process_id = $('#lpagery_dashboard_process_select').val();

                var ajaxData = {
                    action: 'lpagery_get_process_details',
                    id: process_id,
                    "_ajax_nonce": lpagery_ajax_object_root.nonce
                };
                jQuery.get(
                    lpagery_ajax_object_modal.ajax_url,
                    ajaxData,
                    function (response) {
                        let parsed = JSON.parse(response);
                        $('#lpagery_process_purpose').val(parsed.process.raw_purpose)

                    })
            } else {
                update_mode = false;
                $('#lpagery_create_update_text_header').html("created")
                $('#lpagery_create_update_text_button').html("Create")
                $('#lpagery_create_update_text_link').html("created")
                $('#lpagery_create_update_text_preview').html("created")

                $('#lpagery_update_post_hint').hide()
            }

            if (!headersFields.some(header => header.name === "lpagery_id")) {
                headersFields.splice(0, 0, {
                    "name": "lpagery_id",
                    "visible": true,
                    "type": "number",
                    "editing": false,
                    "sorting": true
                })
            }
            data = data.map((element) => {
                let last_lpagery_id = Math.max.apply(Math, (data.filter(element => element["lpagery_id"] != null && !isNaN(element["lpagery_id"])).map(element => element["lpagery_id"])));
                let index_to_set = Math.max(last_lpagery_id, 0) + 1;
                if (element["lpagery_id"] == null || isNaN(element["lpagery_id"])) {

                    element["lpagery_id"] = index_to_set
                }
                return element
            })

            load_grid(data, headersFields);


            $('#lpagery_confirmModal').lpagery_modal({
                escapeClose: false,
                clickClose: false,
                showClose: false
            });
            let lpagery_id_header = $(".jsgrid-header-cell.jsgrid-align-right.jsgrid-header-sortable:contains('lpagery_id')");
            if (lpagery_id_header) {
                lpagery_id_header.click()
            }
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
            console.log(errors)
            $('.lpagery_pagestatus').hide();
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