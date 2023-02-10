<?php

require_once plugin_dir_path( __FILE__ ) . '../controller/PageCreator.php';
require_once plugin_dir_path( __FILE__ ) . '../data/LPageryDao.php';
require_once plugin_dir_path( __FILE__ ) . '../controller/CustomSanitizer.php';
require_once plugin_dir_path( __FILE__ ) . '../controller/SettingsController.php';
require_once plugin_dir_path( __FILE__ ) . '../utils/Utils.php';
require_once plugin_dir_path( __FILE__ ) . '../controller/SubstitutionDataPreparator.php';
class LPageryCreatePostDelegate
{
    /**
     * @throws Exception
     */
    public static function lpagery_create_post( $post )
    {
        $templatePath = (int) $post['templatePath'];
        if ( empty($templatePath) ) {
            throw new Exception( "TEMPLATE PATH EMPTY" );
        }
        $data = $post['data'];
        $json_decode = LPagerySubstitutionDataPreparator::prepare_data( $data );
        $page = get_post( $templatePath );
        $categories = array();
        $tags = array();
        $status = 'publish';
        $slug = LPageryCustomSanitizer::lpagery_sanitize_title_with_dashes( $page->post_title );
        $parent_path = null;
        $keys = array();
        $values = array();
        foreach ( $json_decode as $key => $value ) {
            array_push( $keys, '{' . $key . '}' );
            array_push( $values, $value );
        }
        $params = array(
            "keys"                     => $keys,
            "values"                   => $values,
            "author_id"                => LPagerySettingsController::lpagery_get_author_id(),
            "spintax_enabled"          => LPagerySettingsController::lpagery_get_spintax_enabled(),
            "image_processing_enabled" => LPagerySettingsController::lpagery_get_image_processing_enabled(),
        );
        LPageryPageCreator::lpagery_create_substituted_page(
            $params,
            $page,
            $parent_path,
            $categories,
            $tags,
            $slug,
            $status
        );
        return $page;
    }
    
    /**
     * @param array $size_replacements
     * @param array $keys
     * @param array $values
     * @return array
     */
    private static function add_image_replacements( array $size_replacements, array $keys, array $values ) : array
    {
        $source_srcsets = $size_replacements["source_srcsets"];
        $target_srcsets = $size_replacements["target_srcsets"];
        $keys = array_merge( $keys, $source_srcsets );
        $values = array_merge( $values, $target_srcsets );
        $source_urls = $size_replacements["source_urls"];
        $target_urls = $size_replacements["target_urls"];
        $keys = array_merge( $keys, $source_urls );
        $values = array_merge( $values, $target_urls );
        return array( $keys, $values );
    }

}