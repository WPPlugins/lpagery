<div id="lpagery_confirmModal" class="modal">
    <div id="lpagery_fadeout">


        <div class="modal-container">
            <div class="modal-intro">
                <h3>All pages that will be created. Every row represents one page</h3>
            </div>

        </div>


        <div id="lpagery_page_generation_grid"></div>

        <div id="lps-generate-row">
            <button type="button" value="Cancel" class="lpagery-button cancel-button" name="cancel" id="lpagery_cancel">
                <span class="button__text">Cancel</span>
            </button>
            <div>
                <label for="lpagery_preview-mode">Preview (Only the first page will be created)</label>
                <input type="checkbox" id="lpagery_preview-mode" name="preview-mode" style="margin-right: 10px">
                <button type="button" value="Accept" class="lpagery-button" name="accept" id="lpagery_accept">
                    <span class="button__text">Create Pages</span>
                </button>
            </div>

        </div>
        <div style="float: left; display: grid">
            <span id="lpagery_pause_error"></span>

            <span id="lpagery_pause">Waiting for previous pages to finished...</span>

            <span id="lpagery_pagestatus">test</span>

            <span id="lpagery_ram_status" style="margin-top: 15px">test</span>
            <button type="button" class="lpagery-button" id="lpagery_ignore_ram_protection" style="width: 150px">
                <span class="button__text">Proceed</span>
            </button>

            <div id="lpagery_error-area" hidden style="margin-top: 15px">
                <span id="lpagery_error-text">An error occurred. Report screenshot of this page including the complete error message below to info@lpagery.io</span>
                <span id="lpagery_error-content"></span>
            </div>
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
        <a href="edit.php?post_type=page&orderby=date&order=desc" id="lpagery_created_page_link">Go to the created
            Pages</a>
        <a href="" id="lpagery_close-modal">Close</a>
    </div>
</div>

<div id="lpagery_img_not_found_modal" class="modal" style="width: 400px">
    <p><span id="lpagery_img_not_found_count"></span> images could not be found. Do you want to proceed?</p>

    <button type="button" value="Cancel" class="lpagery-button cancel-button" name="cancel"
            id="lpagery_cancel_img_not_found" rel="modal:close">
        <span class="button__text">No</span>
    </button>
    <button type="button" value="Accept" class="lpagery-button" name="accept" id="lpagery_accept_img_not_found">
        <span class="button__text">Yes</span>
    </button>

</div>
