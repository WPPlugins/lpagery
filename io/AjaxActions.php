<?php

require_once plugin_dir_path( __FILE__ ) . '../controller/CreatePostDelegate.php';
require_once plugin_dir_path( __FILE__ ) . '../data/LPageryDao.php';
require_once plugin_dir_path( __FILE__ ) . '../controller/CustomSanitizer.php';
require_once plugin_dir_path( __FILE__ ) . '../controller/SettingsController.php';
require_once plugin_dir_path( __FILE__ ) . '../controller/SubstitutionHandler.php';
require_once plugin_dir_path( __FILE__ ) . '../utils/Utils.php';
require_once plugin_dir_path( __FILE__ ) . '../utils/MemoryUtils.php';
require_once plugin_dir_path( __FILE__ ) . 'Mapper.php';
add_action( 'wp_ajax_lpagery_fetch_permalink', 'lpagery_fetch_permalink' );
function lpagery_fetch_permalink()
{
    check_ajax_referer( 'lpagery_ajax' );
    $post_id = (int) $_GET['post_id'];
    if ( empty($_GET['slug']) ) {
        return false;
    }
    $slug = strtolower( LPageryCustomSanitizer::lpagery_sanitize_title_with_dashes( $_GET['slug'] ) );
    echo  site_url( get_page_uri( $post_id ) . "/" . $slug ) ;
    wp_die();
}

add_action( 'wp_ajax_lpagery_custom_sanitize_title', 'lpagery_custom_sanitize_title' );
function lpagery_custom_sanitize_title()
{
    check_ajax_referer( 'lpagery_ajax' );
    if ( empty($_GET['slug']) ) {
        return false;
    }
    $slug = strtolower( urldecode( LPageryCustomSanitizer::lpagery_sanitize_title_with_dashes( $_GET['slug'] ) ) );
    echo  esc_html( $slug ) ;
    wp_die();
}

add_action( 'wp_ajax_lpagery_create_posts', 'lpagery_create_posts' );
function lpagery_create_posts()
{
    check_ajax_referer( 'lpagery_ajax' );
    try {
        $response = LPageryCreatePostDelegate::lpagery_create_post( $_POST );
    } catch ( Throwable $exception ) {
        print_r( json_encode( array(
            "success"   => false,
            "exception" => $exception->__toString(),
        ) ) );
        wp_die();
    }
    $memory_usage = array();
    try {
        $memory_usage = LPageryMemoryUtils::lpagery_get_memory_usage();
    } catch ( Throwable $e ) {
    }
    print_r( json_encode( array(
        "success"     => true,
        "mode"        => $response["mode"],
        "used_memory" => $memory_usage,
    ) ) );
    wp_die();
}

add_action( 'wp_ajax_lpagery_save_settings', 'lpagery_save_settings' );
function lpagery_save_settings()
{
    check_ajax_referer( 'lpagery_ajax' );
    $settings = LPageryUtils::lpagery_sanitize_object( $_POST['settings'] );
    $spintax_enabled = rest_sanitize_boolean( $settings['spintax'] );
    $image_processing_enabled = rest_sanitize_boolean( $settings['image_processing'] );
    $author_id = intval( $settings['author_id'] );
    $custom_post_types = $settings['custom_post_types'];
    $custom_post_types = ( isset( $custom_post_types ) ? array_map( 'sanitize_text_field', $custom_post_types ) : array() );
    LPagerySettingsController::lpagery_save_settings(
        $spintax_enabled,
        $custom_post_types,
        $image_processing_enabled,
        $author_id
    );
    wp_die();
}

add_action( 'wp_ajax_lpagery_get_settings', 'lpagery_get_settings' );
function lpagery_get_settings()
{
    check_ajax_referer( 'lpagery_ajax' );
    print_r( LPagerySettingsController::lpagery_get_settings() );
    wp_die();
}

add_action( 'wp_ajax_lpagery_get_pages', 'lpagery_get_pages' );
function lpagery_get_pages()
{
    check_ajax_referer( 'lpagery_ajax' );
    $user_option = unserialize( get_user_option( 'lpagery_settings', get_current_user_id() ) );
    $custom_post_types = (array) $user_option['custom_post_types'];
    array_push( $custom_post_types, "page", "post" );
    $mode = sanitize_text_field( $_GET["mode"] );
    $select = sanitize_text_field( $_GET["select"] );
    $post_id = null;
    if ( array_key_exists( "post_id", $_GET ) ) {
        $post_id = intval( $_GET["post_id"] );
    }
    $posts = LPageryDao::lpagery_search_posts(
        ( isset( $_GET['term'] ) ? sanitize_text_field( $_GET['term'] ) : "" ),
        $custom_post_types,
        $mode,
        $select,
        $post_id
    );
    print_r( json_encode( array_map( "LPageryMapper::lpagery_map_post", $posts ) ) );
    wp_die();
}

add_action( 'wp_ajax_lpagery_get_post_type', 'lpagery_get_post_type' );
function lpagery_get_post_type()
{
    check_ajax_referer( 'lpagery_ajax' );
    $post_id = (int) $_GET['post_id'];
    $post = get_post( $post_id );
    echo  esc_html( $post->post_type ) ;
    wp_die();
}

add_action( 'wp_ajax_lpagery_search_processes', 'lpagery_search_processes' );
function lpagery_search_processes()
{
    check_ajax_referer( 'lpagery_ajax' );
    $post_id = (int) $_GET['post_id'];
    $user_id = (int) $_GET['user_id'];
    $search_term = sanitize_text_field( urldecode( $_GET['purpose'] ) );
    $lpagery_processes = LPageryDao::lpagery_search_processes( $post_id, $user_id, $search_term );
    if ( is_null( $lpagery_processes ) ) {
        return json_encode( array() );
    }
    $return_value = array_map( "LpageryMapper::lpagery_map_process_search", $lpagery_processes );
    print_r( json_encode( $return_value, JSON_NUMERIC_CHECK ) );
    wp_die();
}

add_action( 'wp_ajax_lpagery_get_ram_usage', 'lpagery_get_ram_usage' );
function lpagery_get_ram_usage()
{
    check_ajax_referer( 'lpagery_ajax' );
    print_r( json_encode( LPageryMemoryUtils::lpagery_get_memory_usage() ) );
    wp_die();
}

add_action( 'wp_ajax_lpagery_get_post_title', 'lpagery_get_post_title' );
function lpagery_get_post_title()
{
    check_ajax_referer( 'lpagery_ajax' );
    $post_id = (int) $_GET['post_id'];
    $post = get_post( $post_id );
    echo  esc_html( $post->post_title ) ;
    wp_die();
}

add_action( 'wp_ajax_lpagery_get_users', 'lpagery_get_users' );
function lpagery_get_users()
{
    check_ajax_referer( 'lpagery_ajax' );
    print_r( json_encode( LPageryDao::lpagery_get_users_with_processes(), JSON_NUMERIC_CHECK ) );
    wp_die();
}

add_action( 'wp_ajax_lpagery_get_template_posts', 'lpagery_get_template_posts' );
function lpagery_get_template_posts()
{
    check_ajax_referer( 'lpagery_ajax' );
    print_r( json_encode( LPageryDao::lpagery_get_template_posts(), JSON_NUMERIC_CHECK ) );
    wp_die();
}

add_action( 'wp_ajax_lpagery_upsert_process', 'lpagery_upsert_process' );
function lpagery_upsert_process()
{
    check_ajax_referer( 'lpagery_ajax' );
    $post_id = (int) $_POST['post_id'];
    $process_id = ( isset( $_POST['id'] ) ? (int) $_POST['id'] : -1 );
    $purpose = sanitize_text_field( $_POST['purpose'] );
    $processes = LPageryDao::lpagery_get_process_by_id( $process_id );
    $data = lpagery_extract_process_data( $_POST['data'], ( !empty($processes) ? $processes[0] : null ) );
    $lpagery_process_id = LPageryDao::lpagery_upsert_process(
        $post_id,
        $process_id,
        $purpose,
        $data
    );
    print_r( json_encode( array(
        "process_id" => $lpagery_process_id,
    ) ) );
    wp_die();
}

function lpagery_extract_process_data( $input_data, $process )
{
    check_ajax_referer( 'lpagery_ajax' );
    if ( !$input_data ) {
        return null;
    }
    $categories = ( isset( $input_data['categories'] ) ? $input_data['categories'] : array() );
    $categories = array_map( 'sanitize_text_field', $categories );
    $tags = $input_data['tags'] ?? array();
    $tags = array_map( 'sanitize_text_field', $tags );
    $parent_path = (int) $input_data['parent_path'];
    $slug = sanitize_text_field( $input_data['slug'] );
    $status = sanitize_text_field( $input_data['status'] );
    if ( isset( $process ) ) {
        
        if ( $status == "-1" ) {
            $unserialized_data = unserialize( $process->data );
            $status = $unserialized_data->status ?? get_post_status( $process->post_id );
        }
    
    }
    $data = array(
        "categories"  => $categories,
        "tags"        => $tags,
        "status"      => $status,
        "parent_path" => $parent_path,
        "slug"        => $slug,
    );
    return $data;
}
