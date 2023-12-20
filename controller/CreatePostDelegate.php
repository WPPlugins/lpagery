<?php

require_once plugin_dir_path( __FILE__ ) . '../controller/PageCreator.php';
require_once plugin_dir_path( __FILE__ ) . '../data/LPageryDao.php';
require_once plugin_dir_path( __FILE__ ) . '../controller/CustomSanitizer.php';
require_once plugin_dir_path( __FILE__ ) . '../controller/SettingsController.php';
require_once plugin_dir_path( __FILE__ ) . '../utils/Utils.php';
require_once plugin_dir_path( __FILE__ ) . '../controller/SubstitutionDataPreparator.php';
require_once plugin_dir_path( __FILE__ ) . '../controller/InputParamProvider.php';
class LPageryCreatePostDelegate
{
    /**
     * @throws Exception
     */
    public static function lpagery_create_post( $post )
    {
        $templatePath = (int) $post['templatePath'];
        $process_id = (int) $post['process_id'];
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
        $datetime = null;
        // $parent_path, $categories, $tags, $slug, $status
        $post_settings = array(
            "parent"           => $parent_path,
            "categories"       => $categories,
            "tags"             => $tags,
            "slug"             => $slug,
            "status"           => $status,
            "publish_datetime" => $datetime,
        );
        $mode = LPageryPageCreator::lpagery_create_or_update_post(
            $json_decode,
            $process_id,
            $page,
            $post_settings
        );
        return array(
            "page" => $page,
            "mode" => $mode,
        );
    }

}