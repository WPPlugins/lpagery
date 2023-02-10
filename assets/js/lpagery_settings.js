jQuery(function ($) {

    $('#lpagery_save_settings').on('click', function (e) {
        $.lpageryToggleRotating($(this), true)
        var settings_payload = {
            "_ajax_nonce": lpagery_ajax_object_settings.nonce,

            'action': 'lpagery_save_settings',
            'settings': {
                'spintax': $('#lpagery_spintax-enabled').is(':checked'),
                'image_processing': $('#lpagery_image-processing-enabled').is(':checked'),
                'custom_post_types': $('#lpagery_custom_post_types').val(),
                'author_id': $('#lpagery_author_settings').val()
            }
        }
        $.ajax({
            "method": "post",
            "url": lpagery_ajax_object_settings.ajax_url,
            "data": settings_payload,
            "success": function () {
                setTimeout(function () {
                    $.lpageryToggleRotating($('#lpagery_save_settings'), false)
                    $.lpageryToggleEnabled ($('#lpagery_save_settings'), false);
                }, 300);

            }
        })
    })

    $('.lpagery-settings-input').bind('input keyup', function () {
        $.lpageryToggleEnabled ($('#lpagery_save_settings'), true)
    });
    $.lpagery_load_settings = function () {
        var settings_payload = {
            'action': 'lpagery_get_settings',
            "_ajax_nonce": lpagery_ajax_object_settings.nonce
        }
        jQuery.ajax({
            "method": "get",
            "url": lpagery_ajax_object_settings.ajax_url,
            "data": settings_payload,
            "success": function (response) {
                var parsed = JSON.parse(response);
                console.log(parsed);
                $('#lpagery_author_settings').val(parsed.author_id).change()
                $('#lpagery_spintax-enabled').prop('checked', JSON.parse(parsed.spintax))
                $('#lpagery_image-processing-enabled').prop('checked', JSON.parse(parsed.image_processing))
                $('#lpagery_custom_post_types').val(parsed.custom_post_types).change()
            }
        })
    }
});