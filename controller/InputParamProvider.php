<?php

require_once plugin_dir_path( __FILE__ ) . '../controller/SettingsController.php';
class LPageryInputParamProvider
{
    public static function lpagery_provide_input_params( $json_data, $process_id )
    {
        $keys = array();
        $values = array();
        foreach ( $json_data as $key => $value ) {
            array_push( $keys, '{' . $key . '}' );
            array_push( $values, $value );
        }
        $params = array(
            "keys"                     => $keys,
            "values"                   => $values,
            "author_id"                => LPagerySettingsController::lpagery_get_author_id(),
            "spintax_enabled"          => LPagerySettingsController::lpagery_get_spintax_enabled(),
            "image_processing_enabled" => LPagerySettingsController::lpagery_get_image_processing_enabled(),
            "process_id"               => $process_id,
            "raw_data"                 => $json_data,
        );
        return $params;
    }
    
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