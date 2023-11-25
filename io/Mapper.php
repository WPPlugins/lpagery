<?php

class LpageryMapper
{

    public static function lpagery_map_post($post)
    {
        return array("id" => $post->ID, "title" => $post->post_title);
    }

    public static function lpagery_map_post_extended($post)
    {
        if (!is_array($post)) {
            $post = (array)$post;
        }

        return array(
            "id" => $post["ID"],
            "title" => $post["post_title"],
            "process_id" => $post["process_id"],
            "permalink" => get_permalink($post["ID"]),
            "modified" => boolval($post["modified"])
        );
    }

    public static function lpagery_map_process($lpagery_process)
    {
        $user = get_user_by("id", $lpagery_process->user_id);
        $phpdate = strtotime($lpagery_process->created);
        $mysqldate = date('Y-m-d', $phpdate);
        if (empty($lpagery_process->purpose)) {
            $post_type = ucfirst(get_post_type($lpagery_process->post_id));
            $purpose_text = $post_type . " Creation by " . $user->display_name . " at " . $mysqldate;
        } else {
            $purpose_text = $lpagery_process->purpose . " by " . $user->display_name;
        }

        return array(
            "id" => $lpagery_process->id,
            "post_id" => $lpagery_process->post_id,
            "user" => array("name" => $user->display_name, "email" => $user->user_email),
            "post_count" => $lpagery_process->count,
            "display_purpose" => $purpose_text,
            "raw_purpose" => $lpagery_process->purpose,
            "created" => $mysqldate
        );
    }

    public static function lpagery_map_process_search($lpagery_process)
    {
        $phpdate = strtotime($lpagery_process->created);
        $user = get_user_by("id", $lpagery_process->user_id);

        $mysqldate = date('Y-m-d', $phpdate);
        $post = get_post($lpagery_process->post_id);
        if ($post) {
            $post_array = array(
                "title" => $post->post_title,
                "permalink" => get_permalink($post),
                "type" => get_post_type($post),
                "deleted" => false
            );
        } else {
            $post_array = array(
                "title" => "Deleted (ID: " . $lpagery_process->post_id . ")",
                "deleted" => true
            );
        }

        return array(
            "id" => $lpagery_process->id,
            "post_id" => $lpagery_process->post_id,
            "user_id" => $lpagery_process->user_id,
            "user" => array("name" => $user->display_name, "email" => $user->user_email),
            "post_count" => $lpagery_process->count,
            "display_purpose" => $lpagery_process->purpose,
            "created" => $mysqldate,
            "post" => $post_array
        );
    }


    public static function lpagery_map_process_update_details($lpagery_process, $data)
    {
        $mapped_process = self::lpagery_map_process($lpagery_process);
        $mapped_data = array_map(function ($element) {

            $unserialized = maybe_unserialize($element->data);
            if (property_exists($element, "permalink")) {
                $unserialized['permalink'] = ($element->permalink);
            }

            return $unserialized;
        }, $data);

        return array("process" => $mapped_process,
            "data" => $mapped_data,
            "config_data" => maybe_unserialize($lpagery_process->data)
        );
    }
}