<?php

class LPageryDao {
	private static function lpagery_prepare_in ($values ) {
		return implode( ',', array_map( function ( $value ) {
			global $wpdb;

			// Use the official prepare() function to sanitize the value.
			return sanitize_text_field($wpdb->prepare( '%s', $value ));
		}, $values ) );
	}

	public static function lpagery_search_posts( $term, $types ) {
		global $wpdb;
		$term      = '%' . $term . '%';

		$prepare_in = self::lpagery_prepare_in( $types );
		$prepare = $wpdb->prepare(
			"SELECT ID, post_title FROM $wpdb->posts p where post_title like %s and post_type in ($prepare_in) and post_status in ('private', 'publish', 'draft')", $term
		);
		return $wpdb->get_results( $prepare );
	}
    public static function lpagery_search_attachment( $term ) {
        global $wpdb;
        $term_with_wildcard      = '%' . $term;

        $prepare = $wpdb->prepare(
            "SELECT ID, guid, pm.meta_value as file_name, post_content, post_excerpt, post_title, post_name, post_content_filtered
                    FROM $wpdb->posts p inner join $wpdb->postmeta pm on p.ID = pm.post_id
                    where pm.meta_key = '_wp_attached_file' and pm.meta_value like %s and post_type = 'attachment'
                    order by post_date desc", $term_with_wildcard
        );
        $results = $wpdb->get_results($prepare);

        if(empty($results)) {
            return null;
        }

        $first_result = $results[0];
        return (array)$first_result;
    }

    public static function lpagery_search_attachment_by_id( $id ) {
        global $wpdb;

        $prepare = $wpdb->prepare(
            "SELECT ID,post_title, guid FROM $wpdb->posts p where ID = %s and post_type = 'attachment' ", $id
        );
        return $wpdb->get_results( $prepare );
    }

}