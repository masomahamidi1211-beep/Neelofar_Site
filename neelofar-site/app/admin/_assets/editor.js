CMS.init({
  config: {
    site_url: window.location.origin,
    display_url: window.location.origin,
  },
});

CMS.registerPreviewStyle(
  "body{direction:rtl;font-family:Tahoma,sans-serif;line-height:2;padding:1rem 1.5rem;text-align:justify}img{max-width:100%}",
  { raw: true },
);
