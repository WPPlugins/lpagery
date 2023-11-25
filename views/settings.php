<div class="Main  lpagery-container-with-sidebar" data-title="Settings">
    <div id="lpagery_settings_container">

        <div license="extended" class="license-needed">

            <div id="lpagery_spintax-setting-section" class="settings-area">

                <label class="select-label settings-element">Spintax
                    <div class="tooltip">?
                        <span class="tooltiptext">Check to enable spintax processing For more on this check out our tutorial on spintax: <a target="_blank" rel="noopener noreferrer"
                                    href="https://lpagery.io/docs/create-unique-content-using-the-spintax-function/">Click here</a>
                        If the pages are not looking as expected, try to disable this feature and contact info@lpagery.io
                        </span>
                    </div>
                </label>

                <label class="switch">
                    <input class="lpagery-settings-input" type="checkbox" id="lpagery_spintax-enabled" name="spintax-enabled">
                    <span class="slider round"></span>
                </label>
                    <img style="width: 40px" class="img-pro"
                         src="<?php 
echo  plugin_dir_url( dirname( __FILE__ ) ) . '/../assets/img/pro.svg' ;
?>" alt="pro-image">


            </div>


            <div id="lpagery_image-processing-setting-section" class="settings-area">

                <label class="select-label settings-element">Image Processing (Beta)
                    <div class="tooltip">?
                        <span class="tooltiptext">Check to enable image processing For more on this check out our tutorial on image processing:  <a target="_blank" rel="noopener noreferrer"
                                    href="https://lpagery.io/docs/how-to-use-the-image-processing-feature/">Click here</a> (Only supported for some page builders) It might take more time to create the pages when this feature is enabled
                        </span>
                    </div>
                </label>


                <label class="switch">

                    <input class="lpagery-settings-input" type="checkbox" id="lpagery_image-processing-enabled"
                           name="image-processing-enabled">
                    <span class="slider round"></span>


                </label>

                <img style="width: 40px" class="img-pro"
                     src="<?php 
echo  plugin_dir_url( dirname( __FILE__ ) ) . '/../assets/img/pro.svg' ;
?>" alt="pro-image">

            </div>

            <div id="lpagery_spintax-setting-section" class="settings-area">
                <label for="lpagery_custom_post_types" class="select-label">Select Custom Post Types
                    <div class="tooltip">?
                        <span class="tooltiptext">Choose, which custom post types you want to be able to use as a template page. </span>
                    </div>
                </label>


                <select class="js-example-basic-multiple lpagery-settings-input" name="custom_post_types"
                        id="lpagery_custom_post_types"
                        style="margin-bottom: 20px" multiple="multiple">
                    <?php 
$post_types = LPagerySettingsController::lpagery_get_post_types();
$allowed_html = array(
    'option' => array(
    'value' => array(),
),
);
foreach ( $post_types as $type ) {
    $option = '<option value="' . esc_html( $type ) . '">';
    $option .= esc_html( $type );
    $option .= '</option>';
    echo  wp_kses( $option, $allowed_html ) ;
}
?>
                </select><br>
            </div>


            <div id="lpagery_user-setting-section" class="settings-area">
                <label for="lpagery_author_settings" class="select-label">Select Author
                    <div class="tooltip">?
                        <span class="tooltiptext">Choose, which user should be assigned as author to the created pages</span>
                    </div>
                </label>


                <select class="js-example-basic-single lpagery-settings-input" name="lpagery_author_settings"
                        id="lpagery_author_settings"
                        style="margin-bottom: 20px">
                    <?php 
$users = get_users();
foreach ( $users as $user ) {
    $option = '<option value="' . esc_html( $user->ID ) . '">';
    $option .= esc_html( $user->display_name . " (" . $user->user_email . ")" );
    $option .= '</option>';
    echo  wp_kses( $option, $allowed_html ) ;
}
?>
                </select><br>
            </div>

            <?php 
?>
            <button type="button" value="Save Settings" class="lpagery-button" name="save_settings" id="lpagery_save_settings"
                    disabled>
                <span class="button__text">Save Settings</span>
            </button>
        </div>
    </div>
</div>