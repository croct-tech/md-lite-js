<p align="center">
    <a href="https://croct.com">
        <img src="https://cdn.croct.io/brand/logo/repo-icon-green.svg" alt="Croct" height="80"/>
    </a>
    <br />
    <strong>MD Lite</strong>
    <br />
    A minimalist Markdown parser and render for basic formatting.
</p>
<p align="center">
    <a href="https://www.npmjs.com/package/@croct/md-lite"><img alt="Version" src="https://img.shields.io/npm/v/@croct/md-lite"/></a>
    <a href="https://github.com/croct-tech/md-lite-js/actions/workflows/validate-branch.yaml"><img alt="Build" src="https://github.com/croct-tech/md-lite-js/actions/workflows/validate-branch.yaml/badge.svg" /></a>
    <a href="https://bundlejs.com/?q=@croct/md-lite"><img alt="Gzipped bundle size" src="https://deno.bundlejs.com/badge?q=@croct/md-lite"/></a>
    <br />
    <br />
    <a href="https://github.com/croct-tech/md-lite-js/releases">📦 Releases</a>
    ·
    <a href="https://github.com/croct-tech/md-lite-js/issues/new?labels=bug&template=bug-report.md">🐞 Report Bug</a>
    ·
    <a href="https://github.com/croct-tech/md-lite-js/issues/new?labels=enhancement&template=feature-request.md">✨ Request Feature</a>
</p>

## Introduction

This library provides a fast and simple Markdown parser with zero dependencies.
Perfect for those who need to handle basic Markdown syntax without the overhead of a full-featured Markdown parser.

**Features**

- 🪶 **Lightweight:**  Zero dependencies, under 8 KB gzipped.
- 🌐 **Cross-environment:**  Works in Node.js and browsers.
- ✍️ **Minimalist:** Supports only _italic_, **bold**, ~~strikethrough~~, `inline code`, [links](#), autolinks, 🖼️ images, ¶ paragraphs,
  line breaks, headings, quotes, lists, code blocks, and horizontal rules.
- 🛠 **Flexible:** Render whatever you want, from HTML to JSX.

### Who is this library for?

If you're working on a project that requires rendering Markdown for short texts like titles, subtitles, and descriptions, but you don't need a full-featured Markdown parser, this library is for you.

## Installation

We recommend using [NPM](https://www.npmjs.com) to install the package:

```sh
npm install @croct/md-lite
```

Alternatively, you can use [Yarn](https://yarnpkg.com):

```sh
yarn add @croct/md-lite
```

## Basic usage

The following sections show how to parse and render Markdown using this library.

### Parsing Markdown

To parse a Markdown string into an AST, use the `parse` function:

```ts
import {parse} from '@croct/md-lite';

const markdown = '**Hello**, [World](https://example.com)';

const ast = parse(markdown);
```

The `parse` function returns a tree-like structure called an [Abstract Syntax Tree](https://en.wikipedia.org/wiki/Abstract_syntax_tree) (AST).
You can find the full AST definition [here](/src/ast.ts).
Each node's `source` is the exact text of the input it was parsed from, markers included.
Nodes nested deeper than 100 levels are read as text, so that no input can exhaust the stack.

Italic and bold are read as [CommonMark](https://spec.commonmark.org) reads emphasis, with `*` or `_`,
and strikethrough as [GitHub Flavored Markdown](https://github.github.com/gfm/) does, with one or two `~`.
So `2 * 3 * 4` and `snake_case` read as text, and `***both***` as an italic holding a bold.

Line endings also read as they do in CommonMark. A line ending in a paragraph is a `\n` in its text, without the spaces
around it, while two or more spaces before it, or a backslash, make a hard line break. A blank line, even one with spaces,
separates paragraphs.

Links can also be written as autolinks, like `<https://croct.com>` or `<hello@croct.com>`, which link to the address
they show, an email address with the `mailto:` scheme.

Raw HTML, reference links, and character references, like `&copy;` or `&#169;`, are read as text, as written,
which keeps the parser lightweight. Character references can be decoded when rendering,
as [Decoding character references](#decoding-character-references) shows.

#### Parsing blocks

By default, the parser reads only inline formatting and paragraphs, which suits short texts, like titles.
To also read blocks, as [CommonMark](https://spec.commonmark.org) does, turn on the `blocks` option:

```ts
import {parse} from '@croct/md-lite';

const ast = parse('# Title\n\n- One\n- Two', {blocks: true});
```

These are the blocks it reads:

- Headings, from `# Heading` to `###### Heading`, or a paragraph underlined with `===` or `---`
- Quotes, with each line starting with `>`
- Lists, with items starting with `-`, `*`, or `+`, or with a number followed by `.` or `)`,
  nested by indentation, and with as many paragraphs per item as needed
- Code blocks, fenced by three or more backticks or tildes, with an optional language, or indented by four spaces
- Horizontal rules, like `---`, `***`, or `___`

A list is tight unless a blank line sets its items apart, or the blocks of an item.
The text of the items of a tight list is not wrapped in paragraphs, so that it renders
as a compact list, while every block in a loose list is.

### Rendering Markdown

To render an AST into whatever you want, use the `render` function.
It accepts as input either a Markdown string or an AST:

```ts
import {render} from '@croct/md-lite';

// Passing a string as input is equivalent to calling `parse` first
const markdown = '**Hello**, [World](https://example.com)';

const html = render(markdown, {
    fragment: node => node.children.join(''),
    text: node => node.content,
    bold: node => `<b>${node.children}</b>`,
    italic: node => `<i>${node.children}</i>`,
    strike: node => `<s>${node.children}</s>`,
    code: node => `<code>${node.content}</code>`,
    link: node => `<a href="${node.href}">${node.children}</a>`,
    image: node => `<img src="${node.src}" alt="${node.alt}">`,
    lineBreak: () => '<br>',
    paragraph: node => `<p>${node.children.join('')}</p>`,
    heading: node => `<h${node.level}>${node.children}</h${node.level}>`,
    quote: node => `<blockquote>${node.children.join('')}</blockquote>`,
    orderedList: node => `<ol start="${node.start}">${node.items.join('')}</ol>`,
    unorderedList: node => `<ul>${node.items.join('')}</ul>`,
    listItem: node => `<li>${node.children.join('')}</li>`,
    codeBlock: node => `<pre><code>${node.content}</code></pre>`,
    rule: () => '<hr>',
});
```

Here is an example of how to render the Markdown string above into JSX:

```tsx
import {render} from '@croct/md-lite';

// Passing a string as input is equivalent to calling `parse` first
const markdown = '**Hello**, [World](https://example.com)';

const jsx = render(markdown, {
    fragment: node => node.children,
    text: node => node.content,
    bold: node => <b key={node.index}>{node.children}</b>,
    italic: node => <i key={node.index}>{node.children}</i>,
    strike: node => <s key={node.index}>{node.children}</s>,
    code: node => <code key={node.index}>{node.content}</code>,
    link: node => <a key={node.index} href={node.href}>{node.children}</a>,
    image: node => <img key={node.index} src={node.src} alt={node.alt} />,
    lineBreak: node => <br key={node.index} />,
    paragraph: node => <p key={node.index}>{node.children}</p>,
    heading: node => {
        const Heading = `h${node.level}` as const;

        return <Heading key={node.index}>{node.children}</Heading>;
    },
    quote: node => <blockquote key={node.index}>{node.children}</blockquote>,
    orderedList: node => <ol key={node.index} start={node.start}>{node.items}</ol>,
    unorderedList: node => <ul key={node.index}>{node.items}</ul>,
    listItem: node => <li key={node.index}>{node.children}</li>,
    codeBlock: node => <pre key={node.index}><code>{node.content}</code></pre>,
    rule: node => <hr key={node.index} />,
});
```

#### Handling unsupported features

In some cases, you might want to intentionally omit certain features from your 
rendered Markdown. For instance, if your platform doesn't support image rendering, 
ou can simply return the original source text instead of trying to display the image.

```ts
import {render, unescape} from '@croct/md-lite';

render(markdown, {
    // ... other render functions
    image: node => unescape(node.source),
});
```

This code snippet will simply return the raw source code of the image node 
instead of trying to render it as an image. You can adapt this approach 
to handle any other unsupported feature by defining appropriate render 
functions and accessing the relevant data from the AST.

To render blocks from a string, pass the same option to `render`, like `render(markdown, renderer, {blocks: true})`.
The render functions for blocks are optional. A block without one, like a list
when `unorderedList` is not given, is rendered as a paragraph of its source text,
with its inline formatting, as it would be if blocks were not parsed.

The `lineBreak` function is optional too. Without it, a hard line break is rendered as text holding a line ending.

#### Decoding character references

To render character references as the characters they stand for, decode them in the render functions,
with a library like [entities](https://www.npmjs.com/package/entities):

```ts
import {render} from '@croct/md-lite';
import {decodeHTMLStrict} from 'entities';

render(markdown, {
    // ... other render functions
    text: node => decodeHTMLStrict(node.content),
});
```

Inline code is left as written, as CommonMark reads references anywhere but in code.
What links point to, their titles, and the descriptions of images can be decoded the same way, in `link` and `image`.
As text holds escaped characters without their backslash, a reference with an escaped ampersand, like `\&copy;`,
is decoded too.

## Contributing

Contributions to the package are always welcome! 

- Report any bugs or issues on the [issue tracker](https://github.com/croct-tech/md-lite-js/issues).
- For major changes, please [open an issue](https://github.com/croct-tech/md-lite-js/issues) first to discuss what you would like to change.
- Please make sure to update tests as appropriate.

## Testing

Before running the test suites, the development dependencies must be installed:

```sh
npm install
```

Then, to run all tests:

```sh
npm run test
```

Run the following command to check the code against the style guide:

```sh
npm run lint
```

## Building

Before building the project, the dependencies must be installed:

```sh
npm install
```

Then, to build the project:

```sh
npm run build
```


## License

Copyright © 2015-2023 Croct Limited, All Rights Reserved.

All information contained herein is, and remains the property of Croct Limited. The intellectual, design and technical concepts contained herein are proprietary to Croct Limited s and may be covered by U.S. and Foreign Patents, patents in process, and are protected by trade secret or copyright law. Dissemination of this information or reproduction of this material is strictly forbidden unless prior written permission is obtained from Croct Limited.
