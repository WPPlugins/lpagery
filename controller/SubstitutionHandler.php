<?php

class LPagerySubstitutionHandler
{
    public static function lpagery_substitute( $keys, $values, $content )
    {
        $json = false;
        
        if ( self::is_json( $content ) ) {
            $json = true;
            $content = str_replace( "\\n", "\\\\n", $content );
            $content = json_decode( $content, true );
        }
        
        
        if ( is_object( $content ) ) {
            $content = (object) self::lpagery_substituteArray( $keys, $values, (array) $content );
        } elseif ( is_array( $content ) ) {
            $content = self::lpagery_substituteArray( $keys, $values, (array) $content );
        } else {
            
            if ( is_string( $content ) ) {
                $content = str_ireplace( $keys, $values, $content );
                if ( lpagery_fs()->can_use_premium_code__premium_only() && lpagery_fs()->is_plan( "extended" ) ) {
                    if ( LPagerySettingsController::lpagery_get_spintax_enabled() !== false ) {
                        
                        if ( strpos( $content, '|' ) !== false ) {
                            $spintax = new LPagerySpintax();
                            $content = $spintax->lpagery_process( $content );
                        }
                    
                    }
                }
            }
        
        }
        
        if ( $json ) {
            return json_encode( $content, JSON_HEX_QUOT | JSON_NUMERIC_CHECK );
        }
        return $content;
    }
    
    private static function is_json( $content ) : bool
    {
        return is_string( $content ) && is_array( json_decode( $content, true ) );
    }
    
    public static function lpagery_substituteArray( $keys, $values, $array )
    {
        array_walk_recursive( $array, function ( &$value, $key ) use( $keys, $values ) {
            $value = self::lpagery_substitute( $keys, $values, $value );
        } );
        return $array;
    }

}