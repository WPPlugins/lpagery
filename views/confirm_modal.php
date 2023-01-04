<div id="confirmModal" class="modal">
	<div id="fadeout">


		<div class="modal-container">
			<div class="modal-intro">
				<h3>All pages that will be created. Every row represents one page</h3>
			</div>

		</div>


		<div id="page_generation_grid"></div>

		<div id ="lps-generate-row">
		<button type="button" value="Cancel" class="lpagery-button cancel-button" name="cancel" id="cancel">
			<span class="button__text">Cancel</span>
		</button>
            <div>
                <label for="preview-mode">Preview (Only the first page will be created)</label>
                <input type="checkbox" id="preview-mode" name="preview-mode" style="margin-right: 10px">
                <button type="button" value="Accept" class="lpagery-button" name="accept" id="accept">
                    <span class="button__text">Create Pages</span>
                </button>
            </div>

		</div>
		<span id="pagestatus">test</span>
        <div id="error-area" hidden>
            <span id="error-text">An error occurred. Report error below to info@lpagery.io</span>
            <br>
            <br>
            <span id="error-content"></span>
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
		<a href="edit.php?post_type=page&orderby=date&order=desc" id="created_page_link">Go to the created Pages</a>
		<a href="" id="close-modal">Close</a>
	</div>
</div>

<div id="img_not_found_modal" class="modal" style="width: 400px">
    <p><span id="img_not_found_count"></span> images could not be found. Do you want to proceed?</p>

    <button type="button" value="Cancel" class="lpagery-button cancel-button" name="cancel" id="cancel_img_not_found" rel="modal:close">
        <span class="button__text">No</span>
    </button>
    <button type="button" value="Accept" class="lpagery-button" name="accept" id="accept_img_not_found">
        <span class="button__text">Yes</span>
    </button>

</div>
