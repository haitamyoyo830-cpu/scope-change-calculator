# Scope Change Calculator

A small browser page for pricing extra work when a client asks for more than the original scope. Enter the extra hours at your rate and any fixed costs. It shows what the change adds and the revised project total, and prints a short summary the client can approve and sign.

There is nothing to install and no account to create. The project is free and open-source under the [MIT License](LICENSE).

![Scope Change Calculator with fictional demo data](docs/screenshot.png)

## Example

You're building an online store for Demo: Lantern Books for $3,000. Halfway through, they ask for gift cards and a pre-order page. You enter 10 extra hours at $80 and a $150 gift card plugin. The change comes to $950, the revised project total is $3,950, and the page tells you that's 31.7% more than the original. You add 4 extra days to the timeline, click **Print change summary**, and send the PDF for a signature before starting the work.

## What it does

- Original project total, client, project, reference number, and date.
- Extra hours: any number of lines, each with its own hours and rate. Hours can be decimals, such as 5.5.
- Fixed costs: software, stock photos, outside help, or anything with a set price.
- Live totals: extra hours, fixed costs, the change total, the revised project total, and the percentage increase.
- Optional extra days for the timeline.
- A printable change summary with every item, the totals, and lines for the client's name, signature, and date.
- **New change** keeps the project details and rate and numbers the next change: CR-01, CR-02, and so on.

## Run it

You need a current desktop or mobile browser. You do not need an internet connection after downloading.

1. On the GitHub page, click **Code**, then **Download ZIP**.
2. Unzip the file and put the folder somewhere permanent, such as Documents.
3. Double-click `index.html`.

If you use Git:

```bash
git clone https://github.com/haitamyoyo830-cpu/scope-change-calculator.git
```

Then open `index.html` in the new folder.

To serve it instead, for example on a local network or to use the sample file button:

```bash
python3 -m http.server
```

Then open http://localhost:8000. 

## Try the demo data

Click **Load demo** to see a fictional change request for a bakery website. Click **Undo** to go back to yours.

## Where your data lives

The current change is saved in your browser's local storage, on your device, in plain text. The page makes no network requests.

## Limitations

- One change request is kept at a time. Print or save the PDF before starting a new one.
- No tax or discounts. Add them in your invoice.
- Amounts aren't converted between currencies.
- This doesn't replace a contract. Check how changes work in yours.

## Change it

It is plain HTML, CSS, and JavaScript with no build step and no dependencies. Edit a file and reload the page.

- `core.js`: reading amounts and hours, line totals, the revised total, and the saved format
- `app.js`: the form, line rows, live totals, and the printed summary
- `demo-data.js`: the fictional demo change request
- `styles.css`: colors, layout, and the print layout

The optional tests need [Node.js](https://nodejs.org) 20 or newer. From the project folder:

```bash
node --test
```

## Release notes

### 2026-11-27

- First release: extra hours and fixed costs, revised total and percentage change, timeline days, printable change summary with approval lines, demo data, and tests.

## License

Free and open-source under the [MIT License](LICENSE). You can use it for your own business, change it, and share it.
