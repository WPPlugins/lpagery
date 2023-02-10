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

		if (!is_array($json_decode[0])) {
			$json_decode = array_map('urldecode', $json_decode);
			$json_decode = array_map('sanitize_text_field', $json_decode);
		} else {
			$json_decode = array_map(function ($element) {
				$return_value = array_map('urldecode', $element);
				$return_value = array_map('sanitize_text_field', $return_value);
				return $return_value;
			}, $json_decode);
		}

        return $json_decode;
    }
}
