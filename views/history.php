<div class="Main lpagery-container-without-sidebar" data-title="History">
    <div class="license-needed license-needed-fadeout" license="extended" id="lpagery_history_container" style="width: 1000px">
        <img style="width: 40px;" class="img-pro"
             src="<?php echo plugin_dir_url(dirname(__FILE__)) . '/../assets/img/pro.svg'; ?>">
        <p>
            In this area, you find all page creations in a list.
            You can perform various actions such as bulk delete, filter the list, and download the replacement data of
            the created pages as a CSV file.
            You can go directly to the created pages or bulk edit them by uploading a new file source with clicking on
            the pencil icon.
        </p>
        <div id="lpagery_history_grid"></div>
    </div>

    <div id="lpagery_process_delete_modal" class="modal" style="width: 500px">
        <div class="fadeout">

            <p>The history entry and will be deleted. You won't be able to bulk update the created pages anymore. Do you
                want to continue?</p>

            <div style="margin-bottom: 15px">

                <input type="checkbox" id="lpagery_delete_pages_check">
                <label for="lpagery_delete_pages_check">Delete created pages</label>
            </div>
            <div>

                <button type="button" value="Cancel" class="lpagery-button cancel-button" name="cancel"
                        id="lpagery_cancel_process_delete"
                        rel="modal:close">
                    <span class="button__text">Cancel</span>
                </button>
                <button type="button" value="Accept" class="lpagery-button" name="accept"
                        id="lpagery_accept_process_delete">
                    <span class="button__text">Yes</span>
                </button>
            </div>
            <div class="lpagery-count-container">

                <span class="lpagery_pagestatus" id="lpagery_pagestatus_delete"></span>
            </div>
        </div>
        <div class="check-center">
            <div class="success-checkmark ">
                <div class="check-icon">
                    <span class="icon-line line-tip"></span>
                    <span class="icon-line line-long"></span>
                    <div class="icon-circle"></div>
                    <div class="icon-fix"></div>


                </div>
            </div>
            <a id="lpagery_close-modal-delete" style="cursor: pointer">Close</a>
        </div>
    </div>

<?php

