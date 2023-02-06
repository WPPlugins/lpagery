<?php
class LPagerySubstitutionDataPreparator {

    /**
     * @param $data1
     * @return array
     * @throws Exception
     */
    public static function prepare_data($data)
    {
        if (empty($data)) {
            throw new Exception("DATA EMPTY");
        }
        $data = stripslashes($data);
        if (empty($data)) {
            throw new Exception("DATA EMPTY");
        }
        $json_decode = json_decode($data, true);
        if (!is_array($json_decode)) {
            throw new Exception("INVALID DATA " . $data);
        }
        array_walk_recursive($json_decode, 'sanitize_text_field');
        return $json_decode;
    }
}
