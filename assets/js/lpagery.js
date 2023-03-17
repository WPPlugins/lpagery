jQuery(function ($) {
    $("#lpagery_form_invalid").hide();
    jQuery.validator.setDefaults({
        success: "valid"
    });
    jQuery.validator.addMethod("validate_csv", function (value, element, options) {
        if (!$('#lpagery_modeCsv:checked').val()) {
            return true;
        }
        let filledInputs = $('.csv_input:input').filter((i, element) => {
            return $(element).val().length > 0
        })

        return filledInputs.length === 1;

    }, "Please fill out at least {0} of these fields.");

    var isHeadlessChrome = window.navigator.userAgent.includes("HeadlessChrome");
    //Intro Free Version
    var lpageryIntroShowed = localStorage.getItem('lpagery_intro_showed_free');
    if (!isHeadlessChrome && !lpageryIntroShowed && window.location.href.includes("lpagery") && lpagery_ajax_object_root.is_free_plan && $('#lpagery_dashboard_container').length) {
        let image_url = lpagery_ajax_object_root.plugin_dir + "/../assets/img/LP_Logo_horizontal_2022_RZ.png";
        introJs().setOptions({
            disableInteraction: true,
            showProgress: true,
            showBullets: false,

            steps: [{
                title: 'Welcome to <br><img src="' + image_url + '" width="160px" height="auto" style="padding-top:10px;">',
                intro: 'Let us give you a quick tour around so you can start using LPagery!'
            },
                {
                    element: document.querySelector('.template-path-section'),
                    title: 'Step 1-1: Select a Template Page',
                    intro: 'In the <b>first step</b> you will have to choose your template page.',
                    position: 'right',

                },
                {
                    element: document.querySelector('#lpagery_menu-pages'),
                    title: 'Step 1-2: Creating a template',
                    intro: 'You can use a regular page as template page, you just have to insert certain placeholders. Check out our step-by-step guide on <a href="https://lpagery.io/docs/create-a-template-page/" target="_blank">How to Create a Template Page</a>',
                    position: 'right',

                },


                {
                    element: document.querySelector('.column-left'),
                    title: 'Step 2',
                    intro: 'Next up you have to upload a CSV/XLSX File with your data. Take a look at our tutorial on <a href="https://lpagery.io/docs/set-up-a-csv-file-with-custom-placeholders/">How to set up a CSV File</a>',
                    position: 'right',

                },


                {
                    element: document.querySelector('#lpagery_docs-link'),
                    title: 'More Information',
                    intro: 'For detailed tutorials and more help, make sure to check out our <a href="https://lpagery.io/documentation/">documentation</a>',
                    position: 'bottom',

                },

                {
                    element: document.querySelector('#lpagery_pro-link'),
                    title: 'Go Pro!',
                    intro: 'If you want to have full control over the created pages and use all features, check out our Pro plans:  <a href="https://lpagery.io/pricing/">Go Pro!</a>',
                    position: 'bottom',

                },

            ]
        }).start();
        localStorage.setItem('lpagery_intro_showed_free', true);
    }



    var tabs = $('.tabs');
    var selector = $('.tabs').find('a').length;
    //var selector = $(".tabs").find(".selector");
    var activeItem = tabs.find('.active');
    var activeWidth = activeItem.innerWidth();
    $(".selector").css({
        "left": activeItem.position.left + "px",
        "width": activeWidth + "px"
    });

    $(".tabs").on("click", "a", function (e) {
        e.preventDefault();
        $('.tabs a').removeClass("active");
        $(this).addClass('active');
        var activeWidth = $(this).innerWidth();
        var itemPos = $(this).position();
        $(".selector").css({
            "left": itemPos.left + "px",
            "width": activeWidth + "px"
        });
    });


    $('.js-example-basic-single').select2();
    $('#lpagery_template_path, #lpagery_parent_path').select2({
        ajax: {
            url: lpagery_ajax_object_root.ajax_url,
            data: function (params) {
                return {
                    "_ajax_nonce": lpagery_ajax_object_root.nonce,
                    action: 'lpagery_get_pages',
                    term: params.term
                };

            },
            processResults: function (data) {
                return {
                    results: $.map(JSON.parse(data), function (item) {
                        return {
                            text: item.title,
                            id: item.id
                        }
                    })
                };
            }
        }
    });

    $('.js-example-basic-multiple').select2();


    $('#lpagery_slug').bind('input keyup', function () {
        var $this = $(this);
        var delay = 300; // 2 seconds delay after last input

        clearTimeout($this.data('timer'));
        $this.data('timer', setTimeout(function () {
            $this.removeData('timer');
            refreshSlug();
            // Do your stuff after 2 seconds of last user input
        }, delay));
    });

    $('#lpagery_parent_path').on('change', function (e) {
        refreshSlug();
    })

    $('#lpagery_template_path').on('change', function (e) {
        let slug = $('#lpagery_slug');
        let selectedName = $("#lpagery_template_path option:selected").text();
        if (!slug.val() || lpagery_ajax_object_root.is_free_plan) {
            var ajaxData = {
                action: 'lpagery_custom_sanitize_title',
                slug: encodeURIComponent(selectedName),
                "_ajax_nonce": lpagery_ajax_object_root.nonce
            };
            jQuery.get(
                lpagery_ajax_object_root.ajax_url,
                ajaxData,
                function (response) {
                    slug.val(response)
                    refreshSlug();
                }
            );
        }

    })

    function handleError(e) {
        console.log(e);
        $.lpagery_modal.close();
        $.lpageryToggleRotating($('#lpagery_next'), false)
        $('#lpagery_error_span').show();
    }

    function handleCsv(file) {
        var reader = new FileReader();
        reader.readAsText(file);
        reader.onload = function (e) {
            try {
                var csvContent = e.target.result;

                let delimiters = guessDelimiters(csvContent);
                if (delimiters.length > 1) {
                    console.log("invalid csv")
                }
                var delimiter = delimiters[0];

                let valid_csv = validateCSV(csvContent, delimiter);
                if(!valid_csv || !delimiter) {
                    $('#lpagery_csv_invalid').show()
                    $.lpageryToggleRotating($('#lpagery_next'), false)
                    return;
                }
                var lines = csvContent.split('\n');
                var headers = lines[0];
                let headersFields = $.lpageryGetHeaders(headers.split(delimiter));

                var data = [];
                for (var i = 1; i < lines.length; i++) {
                    var line = lines[i];
                    if (line === '') {
                        continue
                    }
                    var currentValues = line.split(delimiter);

                    var currentData = {};
                    for (let j = 0; j < headersFields.length; j++) {
                        currentData[headersFields[j].name] = currentValues[j];
                    }
                    data.push(currentData)
                }
                $.lpageryShowModal(headersFields, data);
            } catch (e) {
                handleError(e);
            }
        }
    }

    function handleExcel(file) {
        var reader = new FileReader();
        reader.readAsArrayBuffer(file);
        reader.onload = function (e) {
            var fileContent = e.target.result;
            var workbook = XLSX.read(fileContent);
            let jsonSheet = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]]);

            var headers = getHeaders(workbook.Sheets[workbook.SheetNames[0]]);
            let headersFields = $.lpageryGetHeaders(headers);
            $.lpageryShowModal(headersFields, jsonSheet);
        }
    }

    $('#lpagery_next').on('click', function () {
        $('#lpagery_error_span').hide();
        $('#lpagery_form_invalid').hide();
        $('#lpagery_csv_invalid').hide();

        try {

            let lpageryForm = $('#lpagery_form');
            let valid = lpageryForm.validate({
                errorPlacement: function (error, element) {
                    if (element.attr("name") == "template_path")
                        error.insertAfter("#template_error");

                    if (element.attr("name") == "lat")
                        error.insertAfter("#location_error");
                    if (element.attr("name") == "upload_csv" || element.attr("name") == "validate_csv")
                        error.insertAfter("#location_error");
                    if (element.attr("name") == "slug") {
                        error.insertAfter("#slug_preview")
                    }
                },
                rules: {
                    lat: {
                        required: '#lpagery_modeRadius:checked'
                    },
                    google_sheet_url: {
                        validate_csv: true,


                    },
                    upload_csv: {
                        validate_csv: true,

                    }
                }
            }).form()

            if (!valid) {
                $("#lpagery_form_invalid").show();

                return
            }
            $.lpageryToggleRotating($('#lpagery_next'), true)


            let mode = $("input[name$='modeRadio']:checked").val()

            if (mode === 'csv') {
                var file = $('#lpagery_upload_csv').prop('files')[0];
                if (file) {
                    if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
                        handleExcel(file);
                    } else {
                        handleCsv(file);
                    }
                }


            } else if (mode === 'location') {
                if ($.fetchCities) {
                    $.fetchCities();
                }
            } else {
                let googleSheetUrl = $('#lpagery_google_sheet_url').val();
                if (googleSheetUrl && $.fetchGoogleSheet) {
                    $.fetchGoogleSheet();
                }
            }
        } catch (e) {
            handleError(e);
        }
    })

    function refreshSlug() {
        let slugValue = $('#lpagery_slug').val();
        if (slugValue) {
            var ajaxData = {
                "_ajax_nonce": lpagery_ajax_object_root.nonce,
                action: 'lpagery_fetch_permalink',
                post_id: $('#lpagery_parent_path').val(),
                slug: slugValue
            };
            jQuery.get(
                lpagery_ajax_object_root.ajax_url,
                ajaxData,
                function (response) {
                    $('#lpagery_slug_preview').text(response)
                }
            );
        } else {
            $('#lpagery_slug_preview').text('')
        }
    }

    if (lpagery_ajax_object_root.is_permalink_structure_disabled) {
        $('#lpagery_slug_disabled').show();
        $('#lpagery_slug_preview').hide();
    }

    $('.tabs > a').on("click", function (e) {
        let element = $(this)[0];
        switch (element.id) {
            case "lpagery_anchor_settings": {
                $.lpagery_load_settings();
                $("#lpagery_dashboard_container ").hide();
                $("#lpagery_settings_container").show();
                $("#lpagery_pro_container").hide();
                $("#lpagery_presets_container").hide();
                break;
            }
            case "lpagery_anchor_dashboard": {
                $("#lpagery_dashboard_container ").show();
                $("#lpagery_settings_container").hide();
                $("#lpagery_pro_container").hide();
                $("#lpagery_presets_container").hide();

                break;
            }
            case "lpagery_anchor_pro": {
                $("#lpagery_dashboard_container ").hide();
                $("#lpagery_settings_container").hide();
                $("#lpagery_pro_container").show();
                $("#lpagery_presets_container").hide();

            }
        }
    });

    function guessDelimiters (text) {
        let possibleDelimiters =  [',', ';', '\t', '|'];
        return possibleDelimiters.filter(weedOut);

        function weedOut (delimiter) {
            var cache = -1;
            return text.split('\n').every(checkLength);

            function checkLength (line) {
                if (!line) {
                    return true;
                }

                var length = line.split(delimiter).length;
                if (cache < 0) {
                    cache = length;
                }
                return cache === length && length > 1;
            }
        }
    }
    function getHeaders(sheet){
        var header=0, offset = 1;
        var hdr=[];
        var o = {};
        if (sheet == null || sheet["!ref"] == null) return [];
        var range = o.range !== undefined ? o.range : sheet["!ref"];
        var r;
        if (o.header === 1) header = 1;
        else if (o.header === "A") header = 2;
        else if (Array.isArray(o.header)) header = 3;
        switch (typeof range) {
            case 'string':
                r = safe_decode_range(range);
                break;
            case 'number':
                r = safe_decode_range(sheet["!ref"]);
                r.s.r = range;
                break;
            default:
                r = range;
        }
        if (header > 0) offset = 0;
        var rr = XLSX.utils.encode_row(r.s.r);
        var cols = new Array(r.e.c - r.s.c + 1);
        for (var C = r.s.c; C <= r.e.c; ++C) {
            cols[C] = XLSX.utils.encode_col(C);
            var val = sheet[cols[C] + rr];
            switch (header) {
                case 1:
                    hdr.push(C);
                    break;
                case 2:
                    hdr.push(cols[C]);
                    break;
                case 3:
                    hdr.push(o.header[C - r.s.c]);
                    break;
                default:
                    if (val === undefined) continue;
                    hdr.push(XLSX.utils.format_cell(val));
            }
        }
        return hdr;
    }



    function safe_decode_range(range) {
        var o = {s:{c:0,r:0},e:{c:0,r:0}};
        var idx = 0, i = 0, cc = 0;
        var len = range.length;
        for(idx = 0; i < len; ++i) {
            if((cc=range.charCodeAt(i)-64) < 1 || cc > 26) break;
            idx = 26*idx + cc;
        }
        o.s.c = --idx;

        for(idx = 0; i < len; ++i) {
            if((cc=range.charCodeAt(i)-48) < 0 || cc > 9) break;
            idx = 10*idx + cc;
        }
        o.s.r = --idx;

        if(i === len || range.charCodeAt(++i) === 58) { o.e.c=o.s.c; o.e.r=o.s.r; return o; }

        for(idx = 0; i != len; ++i) {
            if((cc=range.charCodeAt(i)-64) < 1 || cc > 26) break;
            idx = 26*idx + cc;
        }
        o.e.c = --idx;

        for(idx = 0; i != len; ++i) {
            if((cc=range.charCodeAt(i)-48) < 0 || cc > 9) break;
            idx = 10*idx + cc;
        }
        o.e.r = --idx;
        return o;
    }
    if(lpagery_ajax_object_root.is_free_plan) {
        $('.license-needed').find($('.select2-selection__arrow')).remove()
    } else {
        $('.img-pro').remove();
    }

    function validateCSV(csv, delimiter) {
        // split the CSV into rows
        const rows = csv.split('\n');

        // check that all rows have the same number of columns
        const expectedNumColumns = rows[0].split(delimiter).length;
        for (let i = 1; i < rows.length; i++) {
            const numColumns = rows[i].split(delimiter).length;
            if (numColumns !== expectedNumColumns) {
                return false;
            }
        }

        // additional rules could be added here, such as checking that certain columns
        // have valid data or that certain rows meet specific criteria

        // if all rules pass, the CSV is considered valid
        return true;
    }
});

