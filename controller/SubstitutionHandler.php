<?php

class LPagerySubstitutionHandler
{
    public static function lpagery_substitute( $params, $content )
    {
        $json = false;
        
        if ( self::is_json( $content ) ) {
            $json = true;
            $content = self::fix_newlines( $content );
            $content = json_decode( $content, true );
        }
        
        
        if ( is_object( $content ) ) {
            $content = (object) self::lpagery_substituteArray( $params, (array) $content );
        } elseif ( is_array( $content ) ) {
            $content = self::lpagery_substituteArray( $params, (array) $content );
        } else {
            
            if ( is_string( $content ) ) {
                $keys = $params["keys"];
                $values = $params["values"];
                $content = str_ireplace( $keys, $values, $content );
                $content = self::handle_spintax( $params, $content );
                if ( self::is_HTML( $content ) ) {
                    foreach ( $keys as $index => $key ) {
                        $replaced_key = str_replace( array( "{", "}" ), "", $key );
                        if ( empty($replaced_key) ) {
                            continue;
                        }
                        
                        if ( str_contains( $content, $replaced_key ) ) {
                            $pattern = "/{(<.*" . $replaced_key . ".*>)\\}/";
                            $replacement = $values[$index];
                            $content = preg_replace( $pattern, $replacement, $content );
                        }
                    
                    }
                }
            }
        
        }
        
        if ( $json ) {
            return json_encode( $content, JSON_HEX_QUOT );
        }
        return $content;
    }
    
    private static function is_HTML( $string )
    {
        
        if ( $string != strip_tags( $string ) ) {
            return true;
        } else {
            return false;
        }
    
    }
    
    private static function is_json( $content ) : bool
    {
        return is_string( $content ) && is_array( json_decode( $content, true ) );
    }
    
    public static function lpagery_substituteArray( $params, $array )
    {
        array_walk_recursive( $array, function ( &$value ) use( $params ) {
            $value = self::lpagery_substitute( $params, $value );
        } );
        return $array;
    }
    
    /**
     * @param $content
     *
     * @return array|mixed|string|string[]|null
     */
    private static function handle_spintax( $params, $content )
    {
        return $content;
    }
    
    /**
     * @param $content
     *
     * @return array|mixed|string|string[]
     */
    private static function fix_newlines( $content )
    {
        if ( str_contains( $content, "\\n" ) && !str_contains( $content, "\\r\\n" ) && !str_contains( $content, "\\\\n" ) ) {
            $content = str_replace( "\\n", "\\\\n", $content );
        }
        return $content;
    }

}