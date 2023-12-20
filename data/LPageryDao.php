<?php

class LPageryDao
{

    public static function init_db()
    {
        global $wpdb;
        $table_name_process = $wpdb->prefix . 'lpagery_process';
        $table_name_process_post = $wpdb->prefix . 'lpagery_process_post';
        $wpdb_collate = $wpdb->collate;
        $sql_process =
            "CREATE TABLE IF NOT EXISTS  {$table_name_process} (
                id      bigint auto_increment     not null ,
			    post_id bigint   not null,
			    user_id bigint   not null,
			    purpose text, 
			    created timestamp not null default '0000-00-00 00:00:00',
			    data  longtext,
			    primary key (id),
			     key  post_id(post_id) ,
			     key  user_id(user_id) 
            )
            COLLATE {$wpdb_collate}";

        $sql_process_post =
            "CREATE TABLE IF NOT EXISTS  {$table_name_process_post} (
                id                 bigint  auto_increment not null,
			    lpagery_post_id        bigint not null,
			    lpagery_process_id bigint                 not null,
			    post_id            bigint                 not null,
			    created            timestamp                      not null default '0000-00-00 00:00:00',
			    modified           timestamp                      not null default '0000-00-00 00:00:00',
			    data               longtext                       not null,
			    primary key (id),
			     key  lpagery_process_id(lpagery_process_id) ,
			     key  post_id(post_id),
			    key lpagery_post_id(lpagery_post_id)
            )
            COLLATE {$wpdb_collate}";

        require_once(ABSPATH . 'wp-admin/includes/upgrade.php');

        dbDelta($sql_process);
        dbDelta($sql_process_post);
        $sql = "ALTER TABLE $table_name_process_post ADD UNIQUE if not exists lpagery_uq_lpagery_post_id_process_id(lpagery_process_id, lpagery_post_id)";

        $wpdb->query($sql);
    }

    private static function lpagery_prepare_in($values)
    {
        return implode(',', array_map(function ($value) {
            global $wpdb;

            // Use the official prepare() function to sanitize the value.
            return sanitize_text_field($wpdb->prepare('%s', $value));
        }, $values));
    }

    public static function lpagery_search_posts($term, $types, $mode, $select, $post_id)
    {
        global $wpdb;
        $term = '%' . $term . '%';
        $table_name_process = $wpdb->prefix . 'lpagery_process';
        $table_name_process_post = $wpdb->prefix . 'lpagery_process_post';

        $prepare_in = self::lpagery_prepare_in($types);
        if (!$term) {
            $term = "";
        }
        if($post_id == null ||  $select !== "lpagery_parent_path") {
            $post_id = 0;
        }

        if ($select === "lpagery_parent_path") {
            $prepare_in = self::lpagery_prepare_in(array(get_post_type($post_id)));
        }
        if ($mode == "update" && $select === "lpagery_parent_path") {

            $prepare = $wpdb->prepare(
                "SELECT ID, post_title FROM $wpdb->posts p where post_title like %s and post_type in ($prepare_in) and post_status in ('private', 'publish', 'draft') 
                                        and not exists(select pp.id from $table_name_process_post pp where pp.post_id = p.id) and $post_id != p.id", $term
            );
        } else if ($mode == "create" || $select === "lpagery_parent_path") {
            $prepare = $wpdb->prepare(
                "SELECT ID, post_title FROM $wpdb->posts p where post_title like %s and post_type in ($prepare_in) and post_status in ('private', 'publish', 'draft') and $post_id != p.id", $term
            );
        } else {
            $prepare = $wpdb->prepare(
                "SELECT p.ID, p.post_title FROM $wpdb->posts p where post_title like %s and post_type in ($prepare_in) and post_status in ('private', 'publish', 'draft') and exists(select pr.id from $table_name_process pr where pr.post_id = p.id ) and $post_id != p.id", $term
            );
        }
        return $wpdb->get_results($prepare);
    }

    public static function lpagery_search_attachment($term)
    {
        global $wpdb;
        $term_with_wildcard = '%' . $term;

        $prepare = $wpdb->prepare(
            "SELECT ID, guid, pm.meta_value as file_name, post_content, post_excerpt, post_title, post_name, post_content_filtered
                    FROM $wpdb->posts p inner join $wpdb->postmeta pm on p.ID = pm.post_id
                    where pm.meta_key = '_wp_attached_file' and pm.meta_value like %s and post_type = 'attachment'
                    order by post_date desc", $term_with_wildcard
        );
        $results = $wpdb->get_results($prepare);

        if (empty($results)) {
            return null;
        }

        return $results;
    }

    public static function lpagery_search_attachment_by_id($id)
    {
        global $wpdb;

        $prepare = $wpdb->prepare(
            "SELECT ID,post_title, guid FROM $wpdb->posts p where ID = %s and post_type = 'attachment' ", $id
        );

        return $wpdb->get_results($prepare);
    }

    public static function lpagery_has_template_pending_changes($id)
    {
        global $wpdb;

        $table_name_process_post = $wpdb->prefix . 'lpagery_process_post';
        $table_name_process = $wpdb->prefix . 'lpagery_process';
        $prepare = $wpdb->prepare("SELECT EXISTS (
                SELECT
                    TABLE_NAME
                FROM
                    information_schema.TABLES
                WHERE
                        TABLE_NAME = %s
            ) as lpagery_table_exists;", $table_name_process_post);
        $result = (array)$wpdb->get_results($prepare)[0];
        if ($result['lpagery_table_exists']) {
            $prepare = $wpdb->prepare(
                "select (count(p.ID) > 0) as post_exists
					from $wpdb->posts p
					         inner join $table_name_process_post lpp on p.ID = lpp.post_id
					         inner join $table_name_process lp on lp.id = lpp.lpagery_process_id
					        inner join $wpdb->posts  source_post on lp.post_id = source_post.id
					where lp.post_id = %s
					  and p.post_status != 'trash' and source_post.post_modified > lpp.modified
					order by p.id", $id
            );
            $result = (array)$wpdb->get_results($prepare)[0];

            return boolval($result['post_exists']);
        }
        return false;
    }

    public static function lpagery_get_posts_by_template_id($id)
    {
        global $wpdb;
        $table_name_process_post = $wpdb->prefix . 'lpagery_process_post';
        $table_name_process = $wpdb->prefix . 'lpagery_process';

        $prepare = $wpdb->prepare(
            "select p.ID, lp.id as process_id, post_title, post_name, (coalesce(lpp.modified < p.post_modified, false)) as modified
					from $wpdb->posts p
			         inner join $table_name_process_post lpp on p.ID = lpp.post_id
			         inner join $table_name_process lp on lp.id = lpp.lpagery_process_id
			where lp.post_id = %s
			  and  p.post_status != 'trash'
			order by p.id", $id
        );

        return $wpdb->get_results($prepare);

    }

    public static function lpagery_get_posts_by_lpagery_id($lpagery_id, $process_id)
    {
        global $wpdb;
        $table_name_process_post = $wpdb->prefix . 'lpagery_process_post';

        $prepare = $wpdb->prepare(
            "select p.ID, post_title, lpagery_process_id as 'process_id', post_name,post_content_filtered,post_excerpt,post_content,post_status,post_parent, (coalesce(lpp.modified < p.post_modified, false)) as modified
					from $table_name_process_post lpp
					         inner join $wpdb->posts p on p.ID = lpp.post_id
					where lpp.lpagery_process_id = %s
					  and p.post_status != 'trash'
					  and lpp.lpagery_post_id = %s order by p.id;", $process_id, $lpagery_id
        );
        return (array)$wpdb->get_results($prepare);

    }

    public static function lpagery_upsert_process($post_id, $process_id, $purpose, $data)
    {
        global $wpdb;

        $current_user_id = get_current_user_id();
        $table_name_process = $wpdb->prefix . 'lpagery_process';
        if (($process_id) < 0) {
            $wpdb->insert($table_name_process, array(
                "post_id" => $post_id,
                "user_id" => $current_user_id,
                "purpose" => $purpose,
                "data" => serialize($data),
                "created" => current_time('mysql')
            ));
        } else {
            if ($data) {
                $wpdb->update($table_name_process, array(
                    "purpose" => $purpose,
                    "data" => serialize($data),
                ), array("id" => $process_id));
            } else {
                $wpdb->update($table_name_process, array(
                    "purpose" => $purpose
                ), array("id" => $process_id));
            }
        }


        return $wpdb->insert_id;
    }

    public static function lpagery_add_post_to_process($process_id, $params, $lpagery_post_id, $post_id)
    {
        global $wpdb;

        $table_name_process_post = $wpdb->prefix . 'lpagery_process_post';
        $wpdb->delete($table_name_process_post, array(
            "lpagery_process_id" => $process_id,
            "lpagery_post_id" => $lpagery_post_id
        ));

        $wpdb->insert($table_name_process_post, array(
            "post_id" => $post_id,
            "lpagery_post_id" => $lpagery_post_id,
            "lpagery_process_id" => $process_id,
            "data" => serialize($params["raw_data"]),
            "created" => current_time('mysql'),
            "modified" => current_time('mysql')
        ));


        return $wpdb->insert_id;
    }


    public static function lpagery_get_processes_by_source_post($post_id)
    {
        global $wpdb;
        $table_name_process = $wpdb->prefix . 'lpagery_process';
        $table_name_process_post = $wpdb->prefix . 'lpagery_process_post';

        $prepare = $wpdb->prepare(
            "select id,
			       user_id,
			       post_id,
			       data,
			       created,
    				purpose,
			       (select count(lpp.id) from $table_name_process_post lpp inner join $wpdb->posts p on p.id = lpp.post_id  where lpp.lpagery_process_id = lp.id and p.post_status != 'trash') as count
			from $table_name_process lp
			where post_id = %s", $post_id
        );

        return $wpdb->get_results($prepare);

    }

    public static function lpagery_search_processes($post_id, $user_id, $search)
    {
        global $wpdb;
        $table_name_process = $wpdb->prefix . 'lpagery_process';
        $table_name_process_post = $wpdb->prefix . 'lpagery_process_post';


        $where_query = array();

        if (is_numeric($post_id) && $post_id >= 0) {
            $where_query[] = "post_id=" . $post_id;
        }
        if (is_numeric($user_id) && $user_id >= 0) {
            $where_query[] = "user_id=" . $user_id;
        }
        if (!empty($search) && $search != 'undefined') {
            $prepared = '%%%' . $search . '%%';

            $where_query[] = sprintf("purpose like '%s'", $prepared);
        }
        if (empty($where_query)) {
            $where_query[] = "true";
        }
        $where_query_text = " WHERE " . implode(' AND ', $where_query) . " ORDER BY created desc";

        $prepare =
            "select id,
			       user_id,
			       post_id,
			       created,
    				purpose,
			        (select count(lpp.id) from $table_name_process_post lpp inner join $wpdb->posts p on p.id = lpp.post_id where lpp.lpagery_process_id = lp.id and p.post_status != 'trash') as count
			from $table_name_process lp	$where_query_text";

        return $wpdb->get_results($prepare);

    }


    public static function lpagery_get_process_by_id($process_id)
    {
        global $wpdb;
        $table_name_process = $wpdb->prefix . 'lpagery_process';
        $table_name_process_post = $wpdb->prefix . 'lpagery_process_post';

        $prepare = $wpdb->prepare(
            "select id,
       				purpose,
			       user_id,
			       post_id,
			       data,
			       created,
			         (select count(lpp.id) from $table_name_process_post lpp inner join $wpdb->posts p on p.id = lpp.post_id where lpp.lpagery_process_id = lp.id and p.post_status != 'trash') as count
			from $table_name_process lp
			where id = %s", $process_id
        );

        return $wpdb->get_results($prepare);

    }


    public static function lpagery_update_process_post_data($process_id, $data, $post_id)
    {
        global $wpdb;

        $table_name_process_post = $wpdb->prefix . 'lpagery_process_post';
        $wpdb->update($table_name_process_post, array(
            "data" => serialize($data),
            "modified" => current_time('mysql')
        ), array("post_id" => $post_id, "lpagery_process_id" => $process_id));

        return $wpdb->insert_id;
    }

    public static function lpagery_update_process_modified($post_id)
    {
        global $wpdb;

        $table_name_process_post = $wpdb->prefix . 'lpagery_process_post';
        $wpdb->update($table_name_process_post, array(
            "modified" => current_time('mysql')
        ), array("post_id" => $post_id));

        return $wpdb->insert_id;
    }

    public static function lpagery_get_process_data($process_id, $download = false)
    {
        global $wpdb;

        $table_name_process_post = $wpdb->prefix . 'lpagery_process_post';

        $prepare = $wpdb->prepare(
            "select post_id, data
			from $table_name_process_post lpp
			inner join $wpdb->posts p on p.id = lpp.post_id
			where lpagery_process_id = %s and p.post_status != 'trash' order by lpp.lpagery_post_id", $process_id
        );
        $results = $wpdb->get_results($prepare);
        if ($download) {
            $results = array_map(function ($value) {
                $permalink = get_permalink($value->post_id);
                $value->permalink = $permalink;
                return $value;
            }, $results);

        }
        return $results;
    }

    public static function lpagery_get_process_post_data($generated_post_id)
    {
        global $wpdb;

        $table_name_process_post = $wpdb->prefix . 'lpagery_process_post';
        $table_name_process = $wpdb->prefix . 'lpagery_process';

        $prepare = $wpdb->prepare(
            "select lpp.data as data, lp.post_id as source_id, lp.id as process_id, lpp.modified as modified
			from $table_name_process_post lpp
			inner join $table_name_process lp on lp.id = lpp.lpagery_process_id
			inner join $wpdb->posts p on p.id = lpp.post_id
			where lpp.post_id = %s and p.post_status != 'trash' order by lpp.id", $generated_post_id
        );

        return $wpdb->get_results($prepare) [0];
    }

    public static function lpagery_get_users_with_processes()
    {
        global $wpdb;

        $table_name_process = $wpdb->prefix . 'lpagery_process';

        return $wpdb->get_results("select u.id, u.display_name from $wpdb->users u where exists(select id from $table_name_process lp where lp.user_id  = u.id)");
    }

    public static function lpagery_get_template_posts()
    {
        global $wpdb;

        $table_name_process = $wpdb->prefix . 'lpagery_process';

        return $wpdb->get_results("SELECT p.id, p.post_title FROM $wpdb->posts p where post_status in ('publish', 'draft','private', 'trash') and exists(select pr.id from $table_name_process pr where pr.post_id = p.id )");
    }

    public static function lpagery_get_posts_by_process($process_id)
    {
        global $wpdb;

        $table_name_process_post = $wpdb->prefix . 'lpagery_process_post';
        $prepare = $wpdb->prepare(
            "select p.id
				from $wpdb->posts p
         inner join $table_name_process_post lpp on p.ID = lpp.post_id where lpp.lpagery_process_id = %s and p.post_status != 'trash'", $process_id
        );

        return $wpdb->get_results($prepare);
    }

    public static function lpagery_delete_process($process_id)
    {
        global $wpdb;
        $table_name_process = $wpdb->prefix . 'lpagery_process';
        $table_name_process_post = $wpdb->prefix . 'lpagery_process_post';
        $wpdb->delete($table_name_process_post, array("lpagery_process_id" => $process_id));
        $wpdb->delete($table_name_process, array("id" => $process_id));
    }

    public static function lpagery_delete_process_post($process_id, $post_id)
    {
        global $wpdb;
        $table_name_process_post = $wpdb->prefix . 'lpagery_process_post';
        $wpdb->delete($table_name_process_post, array("lpagery_process_id" => $process_id, "post_id" => $post_id));
    }

    public static function lpagery_find_post_by_name_equal($search_term, $post_type) {
        global $wpdb;
        $search_term = esc_sql($search_term);
        $search_term = strtolower($search_term);
        $prepare = $wpdb->prepare(
            "select p.id as id, p.post_title as post_title
                from $wpdb->posts p where lower(post_name) = %s and post_type = %s and post_status in ('publish', 'draft', 'private')
            order by post_date
            limit 1;", $search_term, $post_type
        );

        $results = $wpdb->get_results($prepare);
        if(empty($results)) {
            return null;
        }
        return (array) $results[0];
    }
    public static function lpagery_find_post_by_id($id) {
        $post_type = get_post_type($id);
        global $wpdb;
        $id = intval($id);

        $prepare = $wpdb->prepare(
            "select p.id as id, p.post_title as post_title
              from $wpdb->posts p
              where p.id = %s
                and p.post_type = %s
                and p.post_status in ('private', 'draft', 'publish')", $id, $post_type);

        $results = $wpdb->get_results($prepare);
        if(empty($results)) {
            return null;
        }

        return (array) $results[0];
    }


    public static function lpagery_is_post_template_with_created_posts($post_id) {
        global $wpdb;
        $table_name_process = $wpdb->prefix . 'lpagery_process';
        $table_name_process_post = $wpdb->prefix . 'lpagery_process_post';

        $prepare = $wpdb->prepare(
            "select exists(select lpp.id
              from $table_name_process_post lpp
                       inner join $wpdb->posts p on p.ID = lpp.post_id
                       inner join $table_name_process lp on lp.id = lpp.lpagery_process_id
              where p.post_status != 'trash'
                and lp.post_id = %s) as created_page_exists", $post_id
        );

        error_log( json_encode($wpdb->get_results($prepare)[0]->created_page_exists));
        return filter_var($wpdb->get_results($prepare)[0]->created_page_exists, FILTER_VALIDATE_BOOLEAN);
    }
}