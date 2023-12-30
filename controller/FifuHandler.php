<?php

class LPageryFifuHandler
{
    public static function lpagery_handle_fifu($new_id, $raw_data)
    {
        if(array_key_exists("lpagery_fifu_url", $raw_data)) {
            delete_post_meta($new_id, "fifu_image_url");
            add_post_meta($new_id, "fifu_image_url", urldecode($raw_data["lpagery_fifu_url"]));
            if(array_key_exists("lpagery_fifu_alt", $raw_data)) {
                delete_post_meta($new_id, "fifu_image_alt");
                add_post_meta($new_id, "fifu_image_alt", sanitize_text_field($raw_data["lpagery_fifu_alt"]));
            }
        }

    }

}