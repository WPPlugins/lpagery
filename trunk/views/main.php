<body class="lpagery-body">


<div class="lpagery-container">
    <div class="Menu">
        <div class="lpagery-wrapper">
            <row>
                <div class="column">
                    <img src="<?php echo  plugin_dir_url(dirname( __FILE__ )) . '/../assets/img/LP_Logo_horizontal_2022_RZ.png'; ?>"
                         width="250px" height="auto" id="logo">
                </div>
                <div class="column">
                    <nav class="tabs">
                        <div class="selector"></div>
                        <a href="#dashboard" class="active" id="anchor_dashboard"><i class="fas fa-copy"> </i>Dashboard</a>
                        <a href="#settings" id="anchor_settings"><i class="fas fa-wrench"></i>Settings</a>
						<?php if ( lpagery_fs()->is_free_plan() ): ?>
                            <a href="#" id="anchor_pro"><i class="fas fa-bolt" id="anchor_pro"></i>Go Pro!</a>
						<?php endif; ?>
                    </nav>
                </div>
            </row>
        </div>
    </div>


    <main>
        <section id="dashboard_container">

			<?php include_once( 'dashboard.php' ); ?>
        </section>
        <section id="settings_container" hidden>
			<?php include_once( 'settings.php' ); ?>
        </section>

        <section id="pro_container" hidden>
			<?php include_once( 'purchase_pro.php' ); ?>
        </section>
    </main>
	<?php include_once( 'sidebar.php' ); ?>
</div>

<?php include_once( 'confirm_modal.php' ); ?>
</body>
