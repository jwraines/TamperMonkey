// ==UserScript==
// @name         Foxnews script
// @namespace    http://tampermonkey.net/
// @version      2025-07-11
// @description  Disable ad-block dialog
// @author       jwraines
// @match        https://www.tampermonkey.net/index.php?ext=dhdg&updated=true&version=5.3.3
// @match        *://*.foxnews.com/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=tampermonkey.net
// @grant        none
// @run-at       document-end
// ==/UserScript==

// document.addEventListener('DOMContentLoaded', function() {
//     document.body.style.overflow = '';
// });


(function() {
    console.log('Tampermonkey script executing.');

    function startObserver1() {
        const observer1 = new MutationObserver(() => {
            const ab_root = document.querySelector('.fc-ab-root');

            if (ab_root) {
                console.log('ab_root Found!');
                observer1.disconnect(); // stop once found

                ab_root.remove();
                console.log('ab_root Removed!');
            }
            else
            {console.log('ab_root Not Found!');}
        });

        observer1.observe(document.body, { childList: true, subtree: true });
        console.log('Observer1 started.');
    }

    function startObserver2() {
        const observer2 = new MutationObserver(() => {
            const fn_home = document.querySelector('.fn');

            if (fn_home) {
                console.log('fn_home Found!');
                observer2.disconnect(); // stop once found
                fn_home.style = 'overflow: auto';
            }
            else
            {console.log('fn_home Not Found!');}
        });

        observer2.observe(document.body, { childList: true, subtree: true });
        console.log('Observer2 started.');
    }

    function startObserver3() {
        const observer3 = new MutationObserver(() => {
            const fn_body = document.querySelector('body');

            if (fn_body) {
                console.log('fn_body Found!');
                //observer3.disconnect(); // stop once found
                fn_body.style = 'overflow: auto';
            }
            else
            {console.log('fn_body Not Found!');}
        });

        observer3.observe(document.body, { childList: true, subtree: true });
        console.log('Observer3 started.');
    }

    function startContinueButtonClicker() {
        // Match on the button's text: its class (e.g. "_4ao5eF8B") is auto-generated
        // and can change whenever the site is rebuilt.
        function clickContinueButton() {
            for (const button of document.querySelectorAll('button')) {
                const text = button.textContent.trim().replace(/\s+/g, ' ').toLowerCase();

                if (text === 'continue without supporting') {
                    button.click();
                    console.log('Continue without supporting button Clicked!');
                }
            }
        }

        // The prompt ignores clicks made too soon after it appears, so keep clicking
        // for as long as the button is on the page. It can appear at any time after load.
        clickContinueButton();
        setInterval(clickContinueButton, 500);
        console.log('Continue button clicker started.');
    }

    function startAdBlockWallRemover() {
        let lastRemovedAt = 0;

        // The "Welcome to Fox News! It looks like you're using an ad blocker" popup has no
        // dismiss button, so remove it. It is a full-screen fixed <div> placed directly in
        // <body> with a random class name, so it is matched by its text instead.
        function removeAdBlockWall() {
            for (const el of document.body.children) {
                if (el.tagName === 'DIV'
                    && /ad ?blocker/i.test(el.textContent)
                    && getComputedStyle(el).position === 'fixed') {
                    el.remove();
                    lastRemovedAt = Date.now();
                    console.log('Ad blocker wall Removed!');
                }
            }

            // The popup also stops the page scrolling by putting overflow: hidden on <html>.
            // Only undo that shortly after a removal, so the site's own popups are left alone.
            if (Date.now() - lastRemovedAt < 5000 && document.documentElement.style.overflow === 'hidden') {
                document.documentElement.style.overflow = '';
                console.log('Page scrolling restored!');
            }
        }

        removeAdBlockWall();
        setInterval(removeAdBlockWall, 500);
        console.log('Ad blocker wall remover started.');
    }

    function startBackButtonFix() {
        // Two hidden Google ad iframes each navigate once after loading, and every
        // navigation adds a Back-button entry, so Back needs 3 presses to leave an
        // article. Removing them after they navigate does not remove the entries,
        // so remove them as soon as they are added to the page.
        function isHistoryJunkFrame(frame) {
            const src = frame.getAttribute('src') || '';
            return frame.id === 'goog_plcm_frame'                   // DoubleClick "partnerpixels"
                || /\/\/cm\.g\.doubleclick\.net\/partnerpixels/.test(src)
                || /\/\/[^/]*adtrafficquality\.google\//.test(src); // Google "sodar" ad-fraud check
        }

        function removeHistoryJunkFrames(frames) {
            for (const frame of frames) {
                if (isHistoryJunkFrame(frame)) {
                    frame.remove();
                    console.log('Back button junk frame Removed!');
                }
            }
        }

        removeHistoryJunkFrames(document.querySelectorAll('iframe'));

        // The partnerpixels frame is attached to <html> rather than <body>, so watch the whole document.
        const backButtonObserver = new MutationObserver((mutations) => {
            for (const m of mutations) {
                if (m.type === 'attributes') {
                    removeHistoryJunkFrames([m.target]);
                }
                for (const node of m.addedNodes) {
                    if (node.tagName === 'IFRAME') {
                        removeHistoryJunkFrames([node]);
                    } else if (node.querySelectorAll) {
                        removeHistoryJunkFrames(node.querySelectorAll('iframe'));
                    }
                }
            }
        });

        backButtonObserver.observe(document.documentElement, {
            childList: true, subtree: true, attributes: true, attributeFilter: ['src']
        });
        console.log('Back button fix started.');
    }

    function startMastheadAdRemover() {
        // A large "Jetpack Digital" ad (served by Admiral through cargrasp.com) is sometimes
        // inserted above the Fox header a few seconds after load, inside <div id="jpmasthead">
        // directly in <body>. The ad itself is a <div class="jpstage" id="stage_...">.

        // Hide it instantly with CSS so it never flashes on screen...
        const style = document.createElement('style');
        style.textContent = '#jpmasthead, .jpstage { display: none !important; }';
        document.documentElement.appendChild(style);

        // ...and remove it completely so its video and tracking stop as well.
        let mastheadSeen = false;

        function removeMastheadAd() {
            const masthead = document.getElementById('jpmasthead');
            if (masthead) {
                masthead.remove();
                mastheadSeen = true;
                console.log('Masthead ad Removed!');
            }
            for (const stage of document.querySelectorAll('.jpstage')) {
                stage.remove();
                mastheadSeen = true;
                console.log('Jetpack ad stage Removed!');
            }
            if (mastheadSeen) {
                removeMastheadSpace();
            }
        }

        // The ad makes room for itself by pushing the page down (an inline margin/padding/top
        // on <html> or <body>, or an empty spacer). Removing the ad leaves that space behind
        // as a blank black band at the top of the page, so undo it too.
        function removeMastheadSpace() {
            for (const el of [document.documentElement, document.body]) {
                for (const prop of ['margin-top', 'padding-top', 'top', 'transform']) {
                    if (el.style.getPropertyValue(prop)) {
                        el.style.removeProperty(prop);
                        console.log('Masthead space Removed: ' + prop + ' on <' + el.tagName.toLowerCase() + '>');
                    }
                }
            }
            for (const el of document.querySelectorAll('body > [id^="jp"], body > [class^="jp"], html > [id^="jp"], html > [class^="jp"]')) {
                el.remove();
                console.log('Masthead spacer Removed: ' + (el.id || el.className));
            }
        }

        // Diagnostic: if a black band is still at the top, log the element that is there
        // so it can be identified (see the browser console, F12).
        setTimeout(() => {
            const el = document.elementFromPoint(window.innerWidth / 2, 20);
            if (el) {
                console.log('Top-of-page element:', el, 'id=' + el.id, 'class=' + el.className,
                    'height=' + el.getBoundingClientRect().height);
            }
        }, 8000);

        removeMastheadAd();

        const mastheadObserver = new MutationObserver(removeMastheadAd);
        mastheadObserver.observe(document.documentElement, { childList: true, subtree: true });
        console.log('Masthead ad remover started.');
    }


    if (document.body) {
        startObserver1();
        startObserver2();
        startObserver3();
        startContinueButtonClicker();
        startAdBlockWallRemover();
        startBackButtonFix();
        startMastheadAdRemover();
    } else {
        // In rare cases document.body isn't ready even at document-end
        const checkBodyInterval = setInterval(() => {
            if (document.body) {
                clearInterval(checkBodyInterval);
                startObserver1();
                startObserver2();
                startObserver3();
                startContinueButtonClicker();
                startAdBlockWallRemover();
                startBackButtonFix();
                startMastheadAdRemover();
            }
        }, 50);
    }
})();
