jQuery(function ($) {
    let db = {};
    let filter_changed = false;
    let delete_process_id;
    let deletion_started = false;
    let deletion_cancelled = false;
    let ajaxDataUsers = {
        "action": 'lpagery_get_users',
        "_ajax_nonce": lpagery_ajax_object_history.nonce
    };
    let ajaxDataPosts = {
        "action": 'lpagery_get_template_posts',
        "_ajax_nonce": lpagery_ajax_object_history.nonce
    };
    $.when(
        $.ajax({
            url: lpagery_ajax_object_history.ajax_url,
            data: ajaxDataUsers,
            success: function (users) {
                var parsed = JSON.parse(users);
                parsed.splice(0, 0, {"id": -1, "display_name": ""})
                db.users = parsed
            }
        }),
        $.ajax({
            url: lpagery_ajax_object_history.ajax_url,
            data: ajaxDataPosts,
            success: function (posts) {
                var parsed = JSON.parse(posts);
                parsed.splice(0, 0, {"id": -1, "post_title": ""})
                db.posts = parsed;
            }
        })
    ).then(function () {

        let loaded = false;

        $("#lpagery_history_grid").jsGrid({
            width: "100%",
            height: "auto",
            filtering: true,

            autoload: true,
            paging: true,
            selecting: true,

            editing: true,
            pageIndex: 1,
            pageSize: 15,
            pageButtonCount: 3,
            pagerFormat: "{first} {prev} {pages} {next} {last}    {pageIndex} of {pageCount}",
            pagePrevText: "Prev",
            pageNextText: "Next",
            pageFirstText: "First",
            pageLastText: "Last",

            controller: {

                loadData: function (filter) {
                    var userId = filter.user_id;
                    var postId = filter.post_id;
                    if ((filter.user_id !== -1 || filter.post_id !== -1 || filter.purpose !== '') || filter_changed) {
                        localStorage.setItem('lpagery_history_filter', JSON.stringify(filter));
                    }

                    if (!userId || userId === 0) {
                        userId = -1;
                    }
                    if (!postId || postId === 0) {
                        postId = -1;
                    }
                    let ajaxData = {
                        "action": 'lpagery_search_processes',
                        "purpose": encodeURIComponent(filter.purpose),
                        "user_id": userId,
                        "post_id": postId,
                        "_ajax_nonce": lpagery_ajax_object_history.nonce
                    };
                    return $.ajax({
                        url: lpagery_ajax_object_history.ajax_url,
                        data: ajaxData,
                        dataType: "json"
                    }).then(function (result) {

                        if (!Array.isArray(result)) {
                            return [];
                        }
                        return result.map(element => {
                            return {
                                "user_id": element.user_id,
                                "post_id": element.post_id,
                                "id": element.id,
                                "deleted" : element.post.deleted,
                                "post_count": element.post_count,
                                "purpose": element.display_purpose,
                                "created": element.created,
                                "post_title": element.post.title,
                                "user_name": element.user.name,
                                "post_permalink": element.post.permalink,
                                "post_type": element.post.type,
                            }
                        })
                    })
                },
                updateItem: function (item) {
                    let ajaxData = {
                        "action": 'lpagery_upsert_process',
                        "purpose": encodeURIComponent(item.purpose),
                        "id": item.id,
                        "_ajax_nonce": lpagery_ajax_object_history.nonce
                    };
                    $.ajax({
                        url: lpagery_ajax_object_history.ajax_url,
                        data: ajaxData,
                        dataType: "json",
                        method: "post"
                    });
                }
            },
            fields: [
                {
                    name: "id",
                    visible: false
                },
                {
                    name: "deleted",
                    visible: false
                },
                {
                    name: "purpose",
                    "title": "Purpose",
                    type: "text",
                    filtercss: "lpagery-history-filter lpagery-history-filter-purpose",

                    width: 100,
                    editing: true
                },

                {
                    name: "user_id",
                    editing: false,
                    width: 60,
                    title: "User",
                    filtercss: "lpagery-history-filter lpagery-history-filter-user",
                    type: "select",
                    valueType: "number",
                    items: db.users,
                    valueField: "id",
                    textField: "display_name"
                },
                {
                    name: "post_id",
                    width: 100,
                    editing: false,
                    type: "select",
                    title: "Template",
                    filtercss: "lpagery-history-filter lpagery-history-filter-post",

                    items: db.posts,
                    valueField: "id",
                    textField: "post_title",
                    valueType: "number",
                    itemTemplate: function (value, item) {
                        if(item.deleted) {
                            return item.post_title;
                        }
                        return $("<a>").attr("href", item.post_permalink).text(item.post_title);
                    }
                },
                {
                    name: "post_count", title: "#", width: 10, itemTemplate: function (value, item) {
                        return $("<a>").attr("href", 'edit.php?post_type=' + item.post_type + '&lpagery_process=' + item.id + '&orderby=date&order=desc&lang=all').text(value);

                    }
                },
                {name: "created", width: 50, title: "Date"},

                {
                    type: "control", editButton: false, deleteButton: false, width: 50,
                    itemTemplate: function (value, item) {
                        var $result = jsGrid.fields.control.prototype.itemTemplate.apply(this, arguments);

                        var $customButtonEdit = $("<button>").attr({class: "customGridEditbutton jsgrid-button jsgrid-edit-button"})
                            .click(function (e) {
                                $.lpagery_load_update_process(item.id)
                                $('#lpagery_anchor_dashboard').click();
                                e.stopPropagation()
                            });

                        var $customButtonDownload = $("<button>").attr({class: "lpagery-jsgrid-button-download"})
                            .click(function (e) {
                                var ajaxData = {
                                    action: 'lpagery_get_process_details',
                                    id: item.id,
                                    download: true,
                                    "_ajax_nonce": lpagery_ajax_object_root.nonce
                                };
                                jQuery.get(
                                    lpagery_ajax_object_history.ajax_url,
                                    ajaxData,
                                    function (response) {
                                        let parsed = JSON.parse(response);
                                        let data = parsed.data;
                                        let fields = Object.keys(data[0])
                                        let csv = data.map(function (row) {

                                            return fields.map(function (fieldName) {
                                                let value = row[fieldName];
                                                return value == null ? '' : value;
                                            }).join(';')
                                        })
                                        csv.unshift(fields.join(';')) // add header column
                                        csv = csv.join('\r\n');
                                        let file_name = "lpagery_export_" + parsed.process.raw_purpose + "_" + parsed.process.created + ".csv";
                                        file_name = file_name.toLowerCase();
                                        file_name = file_name.replaceAll(" ", "_");

                                        var blob = new Blob([csv], {type: 'text/csv;charset=utf-8;'});

                                        var link = document.createElement("a");
                                        if (link.download !== undefined) { // feature detection
                                            // Browsers that support HTML5 download attribute
                                            var url = URL.createObjectURL(blob);
                                            link.setAttribute("href", url);
                                            link.setAttribute("download", file_name);
                                            link.style.visibility = 'hidden';
                                            document.body.appendChild(link);
                                            link.click();
                                            document.body.removeChild(link);
                                        }

                                    }
                                )
                                e.stopPropagation()
                            });

                        var $customButtonDelete = $("<button>").attr({class: "customGridEditbutton jsgrid-button jsgrid-delete-button lpagery-process-delete-button"})
                            .click(function (e) {
                                $(".check-center").hide();
                                $('.fadeout').css({pointerEvents: "auto"})
                                $('.fadeout').css('opacity', '')
                                delete_process_id = item.id;
                                deletion_cancelled = false;
                                deletion_started = false;
                                $('#lpagery_pagestatus_delete').html("");
                                $.lpageryToggleRotating($('#lpagery_accept_process_delete'), false)
                                $("#lpagery_delete_pages_check").prop('checked', false);
                                $('#lpagery_process_delete_modal').lpagery_modal({
                                    closeExisting: false,
                                    showClose: false
                                });
                                e.stopPropagation();
                            });


                        var $customButtonShortcode = $("<button>").attr({class: "lpagery-tooltip-btn lpagery-jsgrid-button-shortcode"}).attr({"data-tooltip" : "Copy Shortcode to Clipboard to embed page urls"})
                            .click(function (e) {
                                var shortcode = '[lpagery_urls id="' + item.id + '"]';

                                var tempInput = $('<input>');
                                $('body').append(tempInput);
                                tempInput.val(shortcode).select();
                                document.execCommand('copy');
                                tempInput.remove();
                                Toastify({
                                    text: 'Shortcode copied to clipboard: ' + shortcode,
                                    duration: 2000,
                                    close: true,
                                    gravity: "top", // `top` or `bottom`
                                    position: "center", // `left`, `center` or `right`
                                    style: {
                                        background: "linear-gradient(to right, #4f87b7, #73c4b6)",
                                    }
                                }).showToast();
                                e.stopPropagation()

                            });
                        console.log(item);
                        if(!item.deleted) {
                            $result = $result.add($customButtonEdit)
                        }
                        return $result.add($customButtonDownload).add($customButtonDelete).add($customButtonShortcode);


                    }
                }
            ],
            onDataLoaded: function () {
                if (!loaded) {
                    var filter_string = localStorage.getItem('lpagery_history_filter');
                    if (filter_string) {
                        let filter = JSON.parse(filter_string);
                        if (filter.purpose) {
                            $('.lpagery-history-filter-purpose').find('input').val(filter.purpose)
                        }
                        if (filter.user_id) {
                            $('.lpagery-history-filter-user').find('select').val(filter.user_id)
                        }
                        if (filter.post_id) {
                            $('.lpagery-history-filter-post').find('select').val(filter.post_id)
                        }
                        $("#lpagery_history_grid").jsGrid("loadData");
                    }
                    $(".lpagery-history-filter").on("input", function () {
                        filter_changed = true
                    });
                }
                loaded = true;
            },
        });

    })

    $('#lpagery_cancel_process_delete').on('click', function () {
        deletion_cancelled = true;
        if (deletion_started) {
            $.lpageryToggleRotating($('#lpagery_accept_process_delete'), false)
            $("#lpagery_history_grid").jsGrid("loadData");
        }
        $.lpagery_modal.close();
    })

    function delete_process() {
        var ajaxData = {
            action: 'lpagery_delete_process',
            id: delete_process_id,
            delete_pages: $('#lpagery_delete_pages_check').is(':checked'),
            "_ajax_nonce": lpagery_ajax_object_root.nonce
        };
        jQuery.post(
            lpagery_ajax_object_history.ajax_url,
            ajaxData,
            function (response) {
                $.lpageryToggleRotating($('#lpagery_accept_process_delete'), false)
                $("#lpagery_history_grid").jsGrid("loadData");
            });
    }

    function deletePage(data, index) {
        if (data.length === 0) {
            delete_process()
            $.lpagery_modal.close();
            return;
        }
        let post_id = data[index].id;
        var ajaxData = {
            action: 'lpagery_delete_post',
            id: post_id,
            process_id: delete_process_id,
            "_ajax_nonce": lpagery_ajax_object_root.nonce
        };
        jQuery.post(
            lpagery_ajax_object_history.ajax_url,
            ajaxData,
            function (response) {

                $('#lpagery_pagestatus_delete').html("Deleted Page <b>" + (index + 1) + "</b> of <b>" + data.length + "</b>")
                if (index === (data.length - 1) || data.length === 0) {
                    delete_process()
                    jQuery('.fadeout').fadeTo(700, 0.2);
                    $(".check-center").hide();
                    $('.check-center').show();
                    jQuery('.fadeout').css({pointerEvents: "none"})
                    //$.lpagery_modal.close();
                } else if (!deletion_cancelled) {
                    deletePage(data, ++index);
                }
            });

    }

    $('#lpagery_accept_process_delete').on('click', function () {
        $.lpageryToggleRotating($('#lpagery_accept_process_delete'), true)
        let delete_pages = $('#lpagery_delete_pages_check').is(':checked');
        if (!delete_pages) {
            delete_process();
            jQuery('.fadeout').fadeTo(700, 0.2);
            $(".check-center").hide();
            $('.check-center').show();
            jQuery('.fadeout').css({pointerEvents: "none"})

        } else {
            deletion_started = true;
            var ajaxData = {
                action: 'lpagery_get_posts_by_process_id',
                id: delete_process_id,
                "_ajax_nonce": lpagery_ajax_object_root.nonce
            };
            jQuery.get(
                lpagery_ajax_object_history.ajax_url,
                ajaxData,
                function (response) {
                    let parsedResponse = JSON.parse(response);
                    $('#lpagery_pagestatus_delete').show()
                    deletePage(parsedResponse, 0)
                });
        }

    })

    $('#lpagery_close-modal-delete').on('click', function () {
        $.lpagery_modal.close();

    })
})