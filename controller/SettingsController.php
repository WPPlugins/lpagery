<?php

class LPagerySettingsController {

	static function lpagery_filter_post_type( $type ) {
		return ! in_array( $type, array(
			"post",
			"page",
			"attachment",
			"revision",
			"nav_menu_item",
			"custom_css",
			"customize_changeset",
			"oembed_cache",
			"user_request",
			"wp_block",
			"wp_template",
			"wp_template_part",
			"wp_global_styles",
			"wp_navigation"
		) );
	}

	public static function lpagery_get_post_types() {
        return array_filter( get_post_types(array(
            'public'   => true
        )  ), [
			__CLASS__,
			"lpagery_filter_post_type"
		] );
	}

	public static function lpagery_save_settings( $spintax, $post_types, $image_processing_enabled, $author_id ) {

		$settings = array(
			'spintax'           => $spintax,
			'image_processing' => $image_processing_enabled,
			'custom_post_types' => $post_types,
            'author_id' => $author_id
		);

		update_user_option( get_current_user_id(), 'lpagery_settings', serialize( $settings ), false );
	}

	public static function lpagery_get_settings() {
		return json_encode( maybe_unserialize( self::lpagery_get_settings_internal() ) );
	}

	public static function lpagery_get_spintax_enabled() {
		$settings = unserialize( get_user_option( 'lpagery_settings', get_current_user_id() ) );

		if ( $settings == null ) {
			return filter_var( self::lpagery_get_default_settings()['spintax'], FILTER_VALIDATE_BOOLEAN );
		}

		return filter_var( $settings['spintax'], FILTER_VALIDATE_BOOLEAN );
	}

    public static function lpagery_get_image_processing_enabled() {
        $settings = unserialize( get_user_option( 'lpagery_settings', get_current_user_id() ) );

        if ( $settings == null ) {
            return filter_var( self::lpagery_get_default_settings()['image_processing'], FILTER_VALIDATE_BOOLEAN );
        }

        return filter_var( $settings['image_processing'], FILTER_VALIDATE_BOOLEAN );
    }

    public static function lpagery_get_author_id() {
        $settings = unserialize( get_user_option( 'lpagery_settings', get_current_user_id() ) );

        if ( $settings == null ) {
            return filter_var( self::lpagery_get_default_settings()['author_id'], FILTER_VALIDATE_INT );
        }

        return filter_var( $settings['author_id'], FILTER_VALIDATE_INT );
    }

	private static function lpagery_get_settings_internal() {
		if ( lpagery_fs()->is_free_plan() || lpagery_fs()->is_plan_or_trial("standard", true)) {
			return self::lpagery_get_default_settings();
		}
		$user_options = maybe_unserialize(get_user_option( 'lpagery_settings', get_current_user_id()) );
		if($user_options == null) {
			return  self::lpagery_get_default_settings();
		}
        if(!isset($user_options["author_id"]) ) {
            $user_options["author_id"] = strval(get_current_user_id());
        }

		return $user_options;
	}

	private static function lpagery_get_default_settings() {
		return array(
			"spintax" => false,
            'image_processing' => false,
            'author_id' => get_current_user_id()
		);
	}

}