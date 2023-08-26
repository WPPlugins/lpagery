<?php

require_once plugin_dir_path( __FILE__ ) . 'MetaDataHandler.php';
require_once plugin_dir_path( __FILE__ ) . 'SubstitutionHandler.php';
require_once plugin_dir_path( __FILE__ ) . 'PagebuilderHandler.php';
require_once plugin_dir_path( __FILE__ ) . 'SeoPluginHandler.php';
require_once plugin_dir_path( __FILE__ ) . 'InputParamProvider.php';
require_once plugin_dir_path( __FILE__ ) . 'InputParamProvider.php';
require_once plugin_dir_path( __FILE__ ) . '../data/LPageryDao.php';
require_once plugin_dir_path( __FILE__ ) . '../utils/Utils.php';
class LPageryPageCreator
{
    /**
     * @throws Exception
     */
    public static function lpagery_create_or_update_post(
        $json_data,
        $process_id,
        WP_Post $source_post,
        $post_settings
    )
    {
        $lpagery_id = null;
        if ( isset( $json_data["lpagery_id"] ) ) {
            $lpagery_id = $json_data["lpagery_id"];
        }
        list( $parentId, $categories, $tags, $slug, $status ) = LPageryUtils::lpagery_extract_post_settings( $post_settings );
        $params = LPageryInputParamProvider::lpagery_provide_input_params( $json_data, $process_id );
        $replaced = LPagerySubstitutionHandler::lpagery_substitute( $params, $source_post->post_content );
        $replaced_filtered = LPagerySubstitutionHandler::lpagery_substitute( $params, $source_post->post_content_filtered );
        $replaced_title = LPagerySubstitutionHandler::lpagery_substitute( $params, $source_post->post_title );
        $replaced_slug = LPagerySubstitutionHandler::lpagery_substitute( $params, $slug );
        $replaced_excerpt = LPagerySubstitutionHandler::lpagery_substitute( $params, $source_post->post_excerpt );
        $author_id = $params["author_id"];
        if ( $status == "-1" ) {
            $status = $source_post->post_status;
        }
        $new_post = [
            'post_content'          => $replaced,
            'post_content_filtered' => $replaced_filtered,
            'post_title'            => $replaced_title,
            'post_excerpt'          => $replaced_excerpt,
            'post_type'             => $source_post->post_type,
            'comment_status'        => $source_post->comment_status,
            'ping_status'           => $source_post->ping_status,
            'post_password'         => $source_post->post_password,
            'post_name'             => ( $replaced_slug != null ? $replaced_slug : null ),
            'post_parent'           => ( $parentId != null ? $parentId : null ),
            'post_mime_type'        => $source_post->post_mime_type,
            'post_status'           => $status,
            'post_author'           => $author_id,
        ];
        $post_id = wp_insert_post( $new_post );
        wp_set_post_categories( $post_id, $categories );
        wp_set_post_tags( $post_id, $tags );
        LPageryMetaDataHandler::lpagery_copy_post_meta_info(
            $post_id,
            $source_post,
            array( "_lpagery_page_source", "_lpagery_data" ),
            $params,
            $lpagery_id
        );
        LPageryPagebuilderHandler::lpagery_handle_pagebuilder( $source_post->ID, $post_id, $params );
        LPagerySeoPluginHandler::lpagery_handle_seo_plugin( $source_post->ID, $post_id, $params );
        LPageryDao::lpagery_add_post_to_process(
            $process_id,
            $params,
            $lpagery_id,
            $post_id
        );
        return "created";
    }

}