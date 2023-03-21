<?php

require_once "SubstitutionHandler.php";

use Elementor\Plugin as ElementorPlugin;

class LPageryPagebuilderHandler {
	public static function lpagery_handle_pagebuilder( $sourcePostId, $targetPostId, $params ) {
		$post_meta_keys = get_post_custom_keys( $sourcePostId );
		if ( $post_meta_keys == null ) {
			return;
		}
		if ( in_array( '_elementor_version', $post_meta_keys ) ) {
			self::lpagery_handle_elementor( $sourcePostId, $targetPostId, $params );
		}
		if ( in_array( 'brizy', $post_meta_keys ) ) {
			self::lpagery_handle_brizy( $sourcePostId, $targetPostId, $params );
		}
		if ( in_array( 'vcv-pageContent', $post_meta_keys ) ) {
			self::lpagery_handle_visual_composer( $sourcePostId, $targetPostId, $params );
		}
	}

	/**
	 * @param $source_post_id
	 * @param $target_post_id
	 *
	 * @return void
	 */
	private static function lpagery_handle_elementor( $source_post_id, $target_post_id, $params ) {

		$elementor_css_path = WP_CONTENT_DIR . "/uploads/elementor/css/";
		$source_path        = $elementor_css_path . "post-" . $source_post_id . ".css";
		if ( file_exists( $source_path ) ) {
			$css_content = file_get_contents( $source_path );

			$css_content = str_replace( ".elementor-" . $source_post_id, ".elementor-" . $target_post_id, $css_content );
			$css_content = LPagerySubstitutionHandler::lpagery_substitute( $params, $css_content );
			file_put_contents( $elementor_css_path . "post-" . $target_post_id . ".css", $css_content );
		}
		if ( class_exists( "Elementor\Plugin" ) ) {
			$documents_manager = ElementorPlugin::instance()->documents;
			$document          = $documents_manager->get( $target_post_id );
			$document->save( [] );
		}

	}

	private static function lpagery_handle_brizy( $source_post_id, $target_post_id, $params ) {
		$meta_values = get_post_custom_values( "brizy", $source_post_id );
		foreach ( $meta_values as $meta_value ) {
			$deserialized = maybe_unserialize( $meta_value );

			$deserialized = self::replace_brizy_data( $deserialized, 'compiled_html', $params );
			$deserialized = self::replace_brizy_data( $deserialized, 'editor_data', $params );

			delete_post_meta( $target_post_id, "brizy" );

			add_post_meta( $target_post_id, "brizy", LPageryUtils::lpagery_recursively_slash_strings( $deserialized ) );
		}
	}

	private static function replace_brizy_data( $deserialized, $key, $params ) {
		$plain_html                         = base64_decode( $deserialized['brizy-post'][ $key ] );
		$substituted_html                   = LPagerySubstitutionHandler::lpagery_substitute( $params, $plain_html );
		$html_base64                        = base64_encode( $substituted_html );
		$deserialized['brizy-post'][ $key ] = $html_base64;

		return $deserialized;
	}

	private static function lpagery_handle_visual_composer( $sourcePostId, $targetPostId, $params ) {
		$meta_values = get_post_custom_values( "vcv-pageContent", $sourcePostId );
		foreach ( $meta_values as $meta_value ) {
			if ( is_string( $meta_value ) ) {
				$meta_value = rawurldecode( $meta_value );
				$meta_value = LPagerySubstitutionHandler::lpagery_substitute( $params, $meta_value );
				delete_post_meta( $targetPostId, "vcv-pageContent" );
				add_post_meta( $targetPostId, "vcv-pageContent", rawurlencode( $meta_value ) );
			}
		}
	}
}