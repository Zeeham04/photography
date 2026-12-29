# What my eyes Zee

A static site in plain HTML, CSS and JavaScript. There is nothing to install or build.

## Put it on GitHub Pages

1. On GitHub, create a new public repository. Name it `your-username.github.io` for a site at that address, or anything else for `your-username.github.io/repo-name/`.
2. Choose **Add file > Upload files** and drag in everything in this folder, including `photos`.
3. Commit to the `main` branch.
4. Open **Settings > Pages**. Under **Build and deployment**, choose **Deploy from a branch**, then `main` and `/ (root)`, and save.
5. Wait a minute or two. The address appears at the top of that page. Every later commit to `main` updates the site.

`.nojekyll` is an empty file that tells GitHub Pages to serve these files as they are. Its name starts with a dot, so your computer may hide it. If it doesn't upload, choose **Add file > Create new file**, name it `.nojekyll` and commit.

## Add clients or an email address

Both go in the `about` section of `index.html`. Copy one of the `<li>` lines there and change the text. An email link looks like `<li><a href="mailto:you@example.com">you@example.com</a></li>`. Anything you put there is public.

## Add a photo

1. Export a JPG about 1600 px on the long side, with location data removed, into `photos/`. For faster loading, also save a smaller copy with `-800` at the end of its name.
2. In `index.html`, find the section for its type (Sports, Portraits, Street or Event). Copy one `<li class="card">` block there, next to photos from the same event, and change the file names, `width`, `height`, `alt`, event name and notes. Give the notes a new `id` and use the same value in `aria-controls`.

If you skip the smaller copy, point `src` at the full file and delete `srcset`.

Keep the `./` at the start of file paths, so the site works at either kind of address.

## If you edit `style.css` or `script.js`

Change the letters after `?v=` next to that file's name near the top of `index.html`. That makes browsers load the new version right away.

## The photo strand at the top

The DNA strand shows every photo listed in `data-photos` near the top of `index.html`, in that order (sorted by colour). Each entry is a photo's name and its main colour, such as `tram#7a1c22`, and uses a 480 x 640 file in `photos/` ending in `-card.jpg`.
