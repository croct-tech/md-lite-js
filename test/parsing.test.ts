import {parse, unescape} from '../src/parsing';
import type {MarkdownNode} from '../src/ast';

describe('A Markdown parser function', () => {
    type ParsingScenario = {
        input: string,
        output: MarkdownNode,
    };

    function getChildren(node: MarkdownNode): MarkdownNode[] {
        if ('items' in node) {
            return node.items;
        }

        return 'children' in node ? [node.children].flat() : [];
    }

    /**
     * Expects the source of the node and of every node it holds to be as it is in the given text.
     */
    function expectVerbatim(node: MarkdownNode, text: string): void {
        expect(text).toContain(node.source);

        for (const child of getChildren(node)) {
            expectVerbatim(child, node.source);
        }
    }

    it.each(Object.entries<ParsingScenario>({
        paragraphs: {
            input: 'First paragraph.\n\nSecond paragraph.',
            output: {
                type: 'fragment',
                source: 'First paragraph.\n\nSecond paragraph.',
                children: [
                    {
                        type: 'paragraph',
                        source: 'First paragraph.',
                        children: [
                            {
                                type: 'text',
                                source: 'First paragraph.',
                                content: 'First paragraph.',
                            },
                        ],
                    },
                    {
                        type: 'paragraph',
                        source: 'Second paragraph.',
                        children: [
                            {
                                type: 'text',
                                source: 'Second paragraph.',
                                content: 'Second paragraph.',
                            },
                        ],
                    },
                ],
            },
        },
        'paragraphs with different newlines': {
            input: 'First\n\nSecond\r\rThird\r\n\r\nFourth',
            output: {
                type: 'fragment',
                source: 'First\n\nSecond\r\rThird\r\n\r\nFourth',
                children: [
                    {
                        type: 'paragraph',
                        source: 'First',
                        children: [
                            {
                                type: 'text',
                                source: 'First',
                                content: 'First',
                            },
                        ],
                    },
                    {
                        type: 'paragraph',
                        source: 'Second',
                        children: [
                            {
                                type: 'text',
                                source: 'Second',
                                content: 'Second',
                            },
                        ],
                    },
                    {
                        type: 'paragraph',
                        source: 'Third',
                        children: [
                            {
                                type: 'text',
                                source: 'Third',
                                content: 'Third',
                            },
                        ],
                    },
                    {
                        type: 'paragraph',
                        source: 'Fourth',
                        children: [
                            {
                                type: 'text',
                                source: 'Fourth',
                                content: 'Fourth',
                            },
                        ],
                    },
                ],
            },
        },
        'paragraphs leading and trailing newlines': {
            input: '\n\n\r\nFirst paragraph.\n\n\r\nSecond paragraph.\n\n\r\n',
            output: {
                type: 'fragment',
                source: 'First paragraph.\n\n\r\nSecond paragraph.',
                children: [
                    {
                        type: 'paragraph',
                        source: 'First paragraph.',
                        children: [
                            {
                                type: 'text',
                                source: 'First paragraph.',
                                content: 'First paragraph.',
                            },
                        ],
                    },
                    {
                        type: 'paragraph',
                        source: 'Second paragraph.',
                        children: [
                            {
                                type: 'text',
                                source: 'Second paragraph.',
                                content: 'Second paragraph.',
                            },
                        ],
                    },
                ],
            },
        },
        'empty paragraphs': {
            input: '\n\r\r\n',
            output: {
                type: 'fragment',
                source: '',
                children: [],
            },
        },
        'lines ended by a carriage return and a line feed': {
            input: 'First\r\nSecond',
            output: {
                type: 'text',
                source: 'First\r\nSecond',
                content: 'First\nSecond',
            },
        },
        'paragraphs multiple newlines': {
            input: '\n\n\nFirst paragraph.\n\n\nSecond paragraph.\n\n\n\n',
            output: {
                type: 'fragment',
                source: 'First paragraph.\n\n\nSecond paragraph.',
                children: [
                    {
                        type: 'paragraph',
                        source: 'First paragraph.',
                        children: [
                            {
                                type: 'text',
                                source: 'First paragraph.',
                                content: 'First paragraph.',
                            },
                        ],
                    },
                    {
                        type: 'paragraph',
                        source: 'Second paragraph.',
                        children: [
                            {
                                type: 'text',
                                source: 'Second paragraph.',
                                content: 'Second paragraph.',
                            },
                        ],
                    },
                ],
            },
        },
        'mixed paragraphs and text': {
            input: [
                '**First**\n_paragraph_',
                '[Second paragraph](ex)',
                '![Third paragraph](ex)',
                'Fourth paragraph',
            ].join('\n\n'),
            output: {
                type: 'fragment',
                source: [
                    '**First**\n_paragraph_',
                    '[Second paragraph](ex)',
                    '![Third paragraph](ex)',
                    'Fourth paragraph',
                ].join('\n\n'),
                children: [
                    {
                        type: 'paragraph',
                        source: '**First**\n_paragraph_',
                        children: [
                            {
                                type: 'bold',
                                source: '**First**',
                                children: {
                                    type: 'text',
                                    source: 'First',
                                    content: 'First',
                                },
                            },
                            {
                                type: 'text',
                                source: '\n',
                                content: '\n',
                            },
                            {
                                type: 'italic',
                                source: '_paragraph_',
                                children: {
                                    type: 'text',
                                    source: 'paragraph',
                                    content: 'paragraph',
                                },
                            },
                        ],
                    },
                    {
                        type: 'paragraph',
                        source: '[Second paragraph](ex)',
                        children: [
                            {
                                type: 'link',
                                source: '[Second paragraph](ex)',
                                href: 'ex',
                                children: {
                                    type: 'text',
                                    source: 'Second paragraph',
                                    content: 'Second paragraph',
                                },
                            },
                        ],
                    },
                    {
                        type: 'paragraph',
                        source: '![Third paragraph](ex)',
                        children: [
                            {
                                type: 'image',
                                source: '![Third paragraph](ex)',
                                src: 'ex',
                                alt: 'Third paragraph',
                            },
                        ],
                    },
                    {
                        type: 'paragraph',
                        source: 'Fourth paragraph',
                        children: [
                            {
                                type: 'text',
                                source: 'Fourth paragraph',
                                content: 'Fourth paragraph',
                            },
                        ],
                    },
                ],
            },
        },
        text: {
            input: 'Hello, world!',
            output: {
                type: 'text',
                source: 'Hello, world!',
                content: 'Hello, world!',
            },
        },
        bold: {
            input: 'Hello, **world**!',
            output: {
                type: 'fragment',
                source: 'Hello, **world**!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'bold',
                        source: '**world**',
                        children: {
                            type: 'text',
                            source: 'world',
                            content: 'world',
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'bold with start delimited escaped': {
            input: 'Hello, \\**world**!',
            output: {
                type: 'fragment',
                source: 'Hello, \\**world**!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, \\*',
                        content: 'Hello, *',
                    },
                    {
                        type: 'italic',
                        source: '*world*',
                        children: {
                            type: 'text',
                            source: 'world',
                            content: 'world',
                        },
                    },
                    {
                        type: 'text',
                        source: '*!',
                        content: '*!',
                    },
                ],
            },
        },
        'bold with end delimited escaped': {
            input: 'Hello, **world\\**!',
            output: {
                type: 'text',
                source: 'Hello, **world\\**!',
                content: 'Hello, **world**!',
            },
        },
        'bold with escaped asterisk': {
            input: 'Hello, **wor\\*\\*ld**!',
            output: {
                type: 'fragment',
                source: 'Hello, **wor\\*\\*ld**!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'bold',
                        source: '**wor\\*\\*ld**',
                        children: {
                            type: 'text',
                            source: 'wor\\*\\*ld',
                            content: 'wor**ld',
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'bold with newline': {
            input: 'Hello, **\nworld**!',
            output: {
                type: 'text',
                source: 'Hello, **\nworld**!',
                content: 'Hello, **\nworld**!',
            },
        },
        'bold unbalanced': {
            input: 'Hello, **world***!',
            output: {
                type: 'fragment',
                source: 'Hello, **world***!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'bold',
                        source: '**world**',
                        children: {
                            type: 'text',
                            source: 'world',
                            content: 'world',
                        },
                    },
                    {
                        type: 'text',
                        source: '*!',
                        content: '*!',
                    },
                ],
            },
        },
        'italic (underscore)': {
            input: 'Hello, _world_!',
            output: {
                type: 'fragment',
                source: 'Hello, _world_!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'italic',
                        source: '_world_',
                        children: {
                            type: 'text',
                            source: 'world',
                            content: 'world',
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'italic with start delimited escaped (underscore)': {
            input: 'Hello, \\_world_!',
            output: {
                type: 'text',
                source: 'Hello, \\_world_!',
                content: 'Hello, _world_!',
            },
        },
        'italic with end delimited escaped (underscore)': {
            input: 'Hello, _world\\_!',
            output: {
                type: 'text',
                source: 'Hello, _world\\_!',
                content: 'Hello, _world_!',
            },
        },
        'italic with escaped delimiter (underscore)': {
            input: 'Hello, _wor\\_ld_!',
            output: {
                type: 'fragment',
                source: 'Hello, _wor\\_ld_!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'italic',
                        source: '_wor\\_ld_',
                        children: {
                            type: 'text',
                            source: 'wor\\_ld',
                            content: 'wor_ld',
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'italic with newline (underscore)': {
            input: 'Hello, _\nworld_!',
            output: {
                type: 'text',
                source: 'Hello, _\nworld_!',
                content: 'Hello, _\nworld_!',
            },
        },
        'italic (asterisk)': {
            input: 'Hello, *world*!',
            output: {
                type: 'fragment',
                source: 'Hello, *world*!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'italic',
                        source: '*world*',
                        children: {
                            type: 'text',
                            source: 'world',
                            content: 'world',
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'italic with start delimited escaped (asterisk)': {
            input: 'Hello, \\*world*!',
            output: {
                type: 'text',
                source: 'Hello, \\*world*!',
                content: 'Hello, *world*!',
            },
        },
        'italic with end delimited escaped (asterisk)': {
            input: 'Hello, *world\\*!',
            output: {
                type: 'text',
                source: 'Hello, *world\\*!',
                content: 'Hello, *world*!',
            },
        },
        'italic with escaped delimiter (asterisk)': {
            input: 'Hello, *wor\\*ld*!',
            output: {
                type: 'fragment',
                source: 'Hello, *wor\\*ld*!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'italic',
                        source: '*wor\\*ld*',
                        children: {
                            type: 'text',
                            source: 'wor\\*ld',
                            content: 'wor*ld',
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'italic with newline (asterisk)': {
            input: 'Hello, *\nworld*!',
            output: {
                type: 'text',
                source: 'Hello, *\nworld*!',
                content: 'Hello, *\nworld*!',
            },
        },
        'bold and italic': {
            input: 'Hello, ***world***!',
            output: {
                type: 'fragment',
                source: 'Hello, ***world***!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'italic',
                        source: '***world***',
                        children: {
                            type: 'bold',
                            source: '**world**',
                            children: {
                                type: 'text',
                                source: 'world',
                                content: 'world',
                            },
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'bold in italic': {
            input: 'Hello, *a **b** c*!',
            output: {
                type: 'fragment',
                source: 'Hello, *a **b** c*!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'italic',
                        source: '*a **b** c*',
                        children: {
                            type: 'fragment',
                            source: 'a **b** c',
                            children: [
                                {
                                    type: 'text',
                                    source: 'a ',
                                    content: 'a ',
                                },
                                {
                                    type: 'bold',
                                    source: '**b**',
                                    children: {
                                        type: 'text',
                                        source: 'b',
                                        content: 'b',
                                    },
                                },
                                {
                                    type: 'text',
                                    source: ' c',
                                    content: ' c',
                                },
                            ],
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'bold ending italic': {
            input: 'Hello, *a **b***!',
            output: {
                type: 'fragment',
                source: 'Hello, *a **b***!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'italic',
                        source: '*a **b***',
                        children: {
                            type: 'fragment',
                            source: 'a **b**',
                            children: [
                                {
                                    type: 'text',
                                    source: 'a ',
                                    content: 'a ',
                                },
                                {
                                    type: 'bold',
                                    source: '**b**',
                                    children: {
                                        type: 'text',
                                        source: 'b',
                                        content: 'b',
                                    },
                                },
                            ],
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'bold starting italic': {
            input: 'Hello, ***a** b*!',
            output: {
                type: 'fragment',
                source: 'Hello, ***a** b*!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'italic',
                        source: '***a** b*',
                        children: {
                            type: 'fragment',
                            source: '**a** b',
                            children: [
                                {
                                    type: 'bold',
                                    source: '**a**',
                                    children: {
                                        type: 'text',
                                        source: 'a',
                                        content: 'a',
                                    },
                                },
                                {
                                    type: 'text',
                                    source: ' b',
                                    content: ' b',
                                },
                            ],
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'bold after punctuation in italic': {
            input: 'Hello, *a.**b** c*!',
            output: {
                type: 'fragment',
                source: 'Hello, *a.**b** c*!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'italic',
                        source: '*a.**b** c*',
                        children: {
                            type: 'fragment',
                            source: 'a.**b** c',
                            children: [
                                {
                                    type: 'text',
                                    source: 'a.',
                                    content: 'a.',
                                },
                                {
                                    type: 'bold',
                                    source: '**b**',
                                    children: {
                                        type: 'text',
                                        source: 'b',
                                        content: 'b',
                                    },
                                },
                                {
                                    type: 'text',
                                    source: ' c',
                                    content: ' c',
                                },
                            ],
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'bold before punctuation in italic': {
            input: 'Hello, *a **.b** c*!',
            output: {
                type: 'fragment',
                source: 'Hello, *a **.b** c*!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'italic',
                        source: '*a **.b** c*',
                        children: {
                            type: 'fragment',
                            source: 'a **.b** c',
                            children: [
                                {
                                    type: 'text',
                                    source: 'a ',
                                    content: 'a ',
                                },
                                {
                                    type: 'bold',
                                    source: '**.b**',
                                    children: {
                                        type: 'text',
                                        source: '.b',
                                        content: '.b',
                                    },
                                },
                                {
                                    type: 'text',
                                    source: ' c',
                                    content: ' c',
                                },
                            ],
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'bold ending in punctuation in italic': {
            input: 'Hello, *a **b.** c*!',
            output: {
                type: 'fragment',
                source: 'Hello, *a **b.** c*!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'italic',
                        source: '*a **b.** c*',
                        children: {
                            type: 'fragment',
                            source: 'a **b.** c',
                            children: [
                                {
                                    type: 'text',
                                    source: 'a ',
                                    content: 'a ',
                                },
                                {
                                    type: 'bold',
                                    source: '**b.**',
                                    children: {
                                        type: 'text',
                                        source: 'b.',
                                        content: 'b.',
                                    },
                                },
                                {
                                    type: 'text',
                                    source: ' c',
                                    content: ' c',
                                },
                            ],
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'bold closing before punctuation in italic': {
            input: 'Hello, *a **b?**~ c*!',
            output: {
                type: 'fragment',
                source: 'Hello, *a **b?**~ c*!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'italic',
                        source: '*a **b?**~ c*',
                        children: {
                            type: 'fragment',
                            source: 'a **b?**~ c',
                            children: [
                                {
                                    type: 'text',
                                    source: 'a ',
                                    content: 'a ',
                                },
                                {
                                    type: 'bold',
                                    source: '**b?**',
                                    children: {
                                        type: 'text',
                                        source: 'b?',
                                        content: 'b?',
                                    },
                                },
                                {
                                    type: 'text',
                                    source: '~ c',
                                    content: '~ c',
                                },
                            ],
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'bold after a tab in italic': {
            input: 'Hello, *a\t**b** c*!',
            output: {
                type: 'fragment',
                source: 'Hello, *a\t**b** c*!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'italic',
                        source: '*a\t**b** c*',
                        children: {
                            type: 'fragment',
                            source: 'a\t**b** c',
                            children: [
                                {
                                    type: 'text',
                                    source: 'a\t',
                                    content: 'a\t',
                                },
                                {
                                    type: 'bold',
                                    source: '**b**',
                                    children: {
                                        type: 'text',
                                        source: 'b',
                                        content: 'b',
                                    },
                                },
                                {
                                    type: 'text',
                                    source: ' c',
                                    content: ' c',
                                },
                            ],
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'bold starting italic closing after whitespace': {
            input: 'Hello, ***a** b *!',
            output: {
                type: 'fragment',
                source: 'Hello, ***a** b *!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, *',
                        content: 'Hello, *',
                    },
                    {
                        type: 'bold',
                        source: '**a**',
                        children: {
                            type: 'text',
                            source: 'a',
                            content: 'a',
                        },
                    },
                    {
                        type: 'text',
                        source: ' b *!',
                        content: ' b *!',
                    },
                ],
            },
        },
        'bold starting italic closing between punctuation and text': {
            input: 'Hello, ***a**.*b!',
            output: {
                type: 'fragment',
                source: 'Hello, ***a**.*b!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, *',
                        content: 'Hello, *',
                    },
                    {
                        type: 'bold',
                        source: '**a**',
                        children: {
                            type: 'text',
                            source: 'a',
                            content: 'a',
                        },
                    },
                    {
                        type: 'text',
                        source: '.*b!',
                        content: '.*b!',
                    },
                ],
            },
        },
        'empty bold': {
            input: 'Hello, ****!',
            output: {
                type: 'text',
                source: 'Hello, ****!',
                content: 'Hello, ****!',
            },
        },
        'bold starting italic before whitespace': {
            input: 'Hello, *** a** b*!',
            output: {
                type: 'text',
                source: 'Hello, *** a** b*!',
                content: 'Hello, *** a** b*!',
            },
        },
        'asterisks between whitespace': {
            input: 'Hello, 2 * 3 * 4!',
            output: {
                type: 'text',
                source: 'Hello, 2 * 3 * 4!',
                content: 'Hello, 2 * 3 * 4!',
            },
        },
        'underscores in words': {
            input: 'Hello, snake_case_name!',
            output: {
                type: 'text',
                source: 'Hello, snake_case_name!',
                content: 'Hello, snake_case_name!',
            },
        },
        'italic between underscores at word edges': {
            input: 'Hello, _snake_case_!',
            output: {
                type: 'fragment',
                source: 'Hello, _snake_case_!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'italic',
                        source: '_snake_case_',
                        children: {
                            type: 'text',
                            source: 'snake_case',
                            content: 'snake_case',
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'bold in italic between words': {
            input: 'Hello***world***!',
            output: {
                type: 'fragment',
                source: 'Hello***world***!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello',
                        content: 'Hello',
                    },
                    {
                        type: 'italic',
                        source: '***world***',
                        children: {
                            type: 'bold',
                            source: '**world**',
                            children: {
                                type: 'text',
                                source: 'world',
                                content: 'world',
                            },
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'emphasis in a link': {
            input: 'Hello, [*dear* world](https://croct.com)!',
            output: {
                type: 'fragment',
                source: 'Hello, [*dear* world](https://croct.com)!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'link',
                        source: '[*dear* world](https://croct.com)',
                        href: 'https://croct.com',
                        children: {
                            type: 'fragment',
                            source: '*dear* world',
                            children: [
                                {
                                    type: 'italic',
                                    source: '*dear*',
                                    children: {
                                        type: 'text',
                                        source: 'dear',
                                        content: 'dear',
                                    },
                                },
                                {
                                    type: 'text',
                                    source: ' world',
                                    content: ' world',
                                },
                            ],
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'paragraph before blank lines': {
            input: 'Hello, world!\n\n',
            output: {
                type: 'text',
                source: 'Hello, world!',
                content: 'Hello, world!',
            },
        },
        'hard line break of two spaces': {
            input: 'Hello,  \nworld!',
            output: {
                type: 'fragment',
                source: 'Hello,  \nworld!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello,',
                        content: 'Hello,',
                    },
                    {
                        type: 'lineBreak',
                        source: '  \n',
                    },
                    {
                        type: 'text',
                        source: 'world!',
                        content: 'world!',
                    },
                ],
            },
        },
        'hard line break of more spaces': {
            input: 'Hello,     \nworld!',
            output: {
                type: 'fragment',
                source: 'Hello,     \nworld!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello,',
                        content: 'Hello,',
                    },
                    {
                        type: 'lineBreak',
                        source: '     \n',
                    },
                    {
                        type: 'text',
                        source: 'world!',
                        content: 'world!',
                    },
                ],
            },
        },
        'hard line break of a backslash': {
            input: 'Hello,\\\nworld!',
            output: {
                type: 'fragment',
                source: 'Hello,\\\nworld!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello,',
                        content: 'Hello,',
                    },
                    {
                        type: 'lineBreak',
                        source: '\\\n',
                    },
                    {
                        type: 'text',
                        source: 'world!',
                        content: 'world!',
                    },
                ],
            },
        },
        'hard line break of a backslash after a space': {
            input: 'Hello, \\\nworld!',
            output: {
                type: 'fragment',
                source: 'Hello, \\\nworld!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'lineBreak',
                        source: '\\\n',
                    },
                    {
                        type: 'text',
                        source: 'world!',
                        content: 'world!',
                    },
                ],
            },
        },
        'hard line breaks in a row': {
            input: 'Hello,\\\n\\\nworld!',
            output: {
                type: 'fragment',
                source: 'Hello,\\\n\\\nworld!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello,',
                        content: 'Hello,',
                    },
                    {
                        type: 'lineBreak',
                        source: '\\\n',
                    },
                    {
                        type: 'lineBreak',
                        source: '\\\n',
                    },
                    {
                        type: 'text',
                        source: 'world!',
                        content: 'world!',
                    },
                ],
            },
        },
        'hard line break of a carriage return': {
            input: 'Hello,  \rworld!',
            output: {
                type: 'fragment',
                source: 'Hello,  \rworld!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello,',
                        content: 'Hello,',
                    },
                    {
                        type: 'lineBreak',
                        source: '  \r',
                    },
                    {
                        type: 'text',
                        source: 'world!',
                        content: 'world!',
                    },
                ],
            },
        },
        'hard line break of a carriage return and a line feed': {
            input: 'Hello,\\\r\nworld!',
            output: {
                type: 'fragment',
                source: 'Hello,\\\r\nworld!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello,',
                        content: 'Hello,',
                    },
                    {
                        type: 'lineBreak',
                        source: '\\\r\n',
                    },
                    {
                        type: 'text',
                        source: 'world!',
                        content: 'world!',
                    },
                ],
            },
        },
        'hard line break before an indented line': {
            input: 'Hello,  \n   world!',
            output: {
                type: 'fragment',
                source: 'Hello,  \n   world!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello,',
                        content: 'Hello,',
                    },
                    {
                        type: 'lineBreak',
                        source: '  \n',
                    },
                    {
                        type: 'text',
                        source: 'world!',
                        content: 'world!',
                    },
                ],
            },
        },
        'hard line break after a tab': {
            input: 'Hello,\t  \nworld!',
            output: {
                type: 'fragment',
                source: 'Hello,\t  \nworld!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello,\t',
                        content: 'Hello,\t',
                    },
                    {
                        type: 'lineBreak',
                        source: '  \n',
                    },
                    {
                        type: 'text',
                        source: 'world!',
                        content: 'world!',
                    },
                ],
            },
        },
        'hard line break after an emphasis': {
            input: '*Hello*,  \nworld!',
            output: {
                type: 'fragment',
                source: '*Hello*,  \nworld!',
                children: [
                    {
                        type: 'italic',
                        source: '*Hello*',
                        children: {
                            type: 'text',
                            source: 'Hello',
                            content: 'Hello',
                        },
                    },
                    {
                        type: 'text',
                        source: ',',
                        content: ',',
                    },
                    {
                        type: 'lineBreak',
                        source: '  \n',
                    },
                    {
                        type: 'text',
                        source: 'world!',
                        content: 'world!',
                    },
                ],
            },
        },
        'hard line break in an emphasis': {
            input: '*Hello,  \nworld*!',
            output: {
                type: 'fragment',
                source: '*Hello,  \nworld*!',
                children: [
                    {
                        type: 'italic',
                        source: '*Hello,  \nworld*',
                        children: {
                            type: 'fragment',
                            source: 'Hello,  \nworld',
                            children: [
                                {
                                    type: 'text',
                                    source: 'Hello,',
                                    content: 'Hello,',
                                },
                                {
                                    type: 'lineBreak',
                                    source: '  \n',
                                },
                                {
                                    type: 'text',
                                    source: 'world',
                                    content: 'world',
                                },
                            ],
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'hard line break in a link': {
            input: '[Hello,  \nworld](a)!',
            output: {
                type: 'fragment',
                source: '[Hello,  \nworld](a)!',
                children: [
                    {
                        type: 'link',
                        source: '[Hello,  \nworld](a)',
                        href: 'a',
                        children: {
                            type: 'fragment',
                            source: 'Hello,  \nworld',
                            children: [
                                {
                                    type: 'text',
                                    source: 'Hello,',
                                    content: 'Hello,',
                                },
                                {
                                    type: 'lineBreak',
                                    source: '  \n',
                                },
                                {
                                    type: 'text',
                                    source: 'world',
                                    content: 'world',
                                },
                            ],
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'hard line break at the start of a link': {
            input: '[  \nworld](a)!',
            output: {
                type: 'fragment',
                source: '[  \nworld](a)!',
                children: [
                    {
                        type: 'link',
                        source: '[  \nworld](a)',
                        href: 'a',
                        children: {
                            type: 'fragment',
                            source: '  \nworld',
                            children: [
                                {
                                    type: 'lineBreak',
                                    source: '  \n',
                                },
                                {
                                    type: 'text',
                                    source: 'world',
                                    content: 'world',
                                },
                            ],
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'hard line break at the end of a link': {
            input: '[Hello,\\\n](a)!',
            output: {
                type: 'fragment',
                source: '[Hello,\\\n](a)!',
                children: [
                    {
                        type: 'link',
                        source: '[Hello,\\\n](a)',
                        href: 'a',
                        children: {
                            type: 'fragment',
                            source: 'Hello,\\\n',
                            children: [
                                {
                                    type: 'text',
                                    source: 'Hello,',
                                    content: 'Hello,',
                                },
                                {
                                    type: 'lineBreak',
                                    source: '\\\n',
                                },
                            ],
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'hard line break in an image': {
            input: '![Hello,  \nworld](a)',
            output: {
                type: 'image',
                source: '![Hello,  \nworld](a)',
                src: 'a',
                alt: 'Hello,\nworld',
            },
        },
        'soft line break after spaces': {
            input: 'Hello, \nworld!',
            output: {
                type: 'text',
                source: 'Hello, \nworld!',
                content: 'Hello,\nworld!',
            },
        },
        'soft line break before spaces': {
            input: 'Hello,\n   world!',
            output: {
                type: 'text',
                source: 'Hello,\n   world!',
                content: 'Hello,\nworld!',
            },
        },
        'soft line break before a tab': {
            input: 'Hello,\n\tworld!',
            output: {
                type: 'text',
                source: 'Hello,\n\tworld!',
                content: 'Hello,\nworld!',
            },
        },
        'soft line break after a tab': {
            input: 'Hello,\t\nworld!',
            output: {
                type: 'text',
                source: 'Hello,\t\nworld!',
                content: 'Hello,\t\nworld!',
            },
        },
        'soft line break after a space and a tab': {
            input: 'Hello,  \t\nworld!',
            output: {
                type: 'text',
                source: 'Hello,  \t\nworld!',
                content: 'Hello,  \t\nworld!',
            },
        },
        'soft line break after a tab and a space': {
            input: 'Hello,\t \nworld!',
            output: {
                type: 'text',
                source: 'Hello,\t \nworld!',
                content: 'Hello,\t\nworld!',
            },
        },
        'soft line break of a carriage return': {
            input: 'Hello,\rworld!',
            output: {
                type: 'text',
                source: 'Hello,\rworld!',
                content: 'Hello,\nworld!',
            },
        },
        'spaces at the end': {
            input: 'Hello, world!  ',
            output: {
                type: 'text',
                source: 'Hello, world!',
                content: 'Hello, world!',
            },
        },
        'spaces and tabs at the end': {
            input: 'Hello, world! \t ',
            output: {
                type: 'text',
                source: 'Hello, world!',
                content: 'Hello, world!',
            },
        },
        'backslash at the end': {
            input: 'Hello, world!\\',
            output: {
                type: 'text',
                source: 'Hello, world!\\',
                content: 'Hello, world!\\',
            },
        },
        'backslash before a line ending at the end': {
            input: 'Hello, world!\\\n',
            output: {
                type: 'text',
                source: 'Hello, world!\\',
                content: 'Hello, world!\\',
            },
        },
        'spaces before a line ending at the end': {
            input: 'Hello, world!  \n',
            output: {
                type: 'text',
                source: 'Hello, world!',
                content: 'Hello, world!',
            },
        },
        'spaces at the start': {
            input: '   Hello, world!',
            output: {
                type: 'text',
                source: 'Hello, world!',
                content: 'Hello, world!',
            },
        },
        'backslash before a blank line': {
            input: 'Hello,\\\n\nworld!',
            output: {
                type: 'fragment',
                source: 'Hello,\\\n\nworld!',
                children: [
                    {
                        type: 'paragraph',
                        source: 'Hello,\\',
                        children: [
                            {
                                type: 'text',
                                source: 'Hello,\\',
                                content: 'Hello,\\',
                            },
                        ],
                    },
                    {
                        type: 'paragraph',
                        source: 'world!',
                        children: [
                            {
                                type: 'text',
                                source: 'world!',
                                content: 'world!',
                            },
                        ],
                    },
                ],
            },
        },
        'spaces before a blank line': {
            input: 'Hello,  \n\nworld!',
            output: {
                type: 'fragment',
                source: 'Hello,  \n\nworld!',
                children: [
                    {
                        type: 'paragraph',
                        source: 'Hello,  ',
                        children: [
                            {
                                type: 'text',
                                source: 'Hello,',
                                content: 'Hello,',
                            },
                        ],
                    },
                    {
                        type: 'paragraph',
                        source: 'world!',
                        children: [
                            {
                                type: 'text',
                                source: 'world!',
                                content: 'world!',
                            },
                        ],
                    },
                ],
            },
        },
        'spaces and tabs before a blank line': {
            input: 'Hello, \t\n\nworld!',
            output: {
                type: 'fragment',
                source: 'Hello, \t\n\nworld!',
                children: [
                    {
                        type: 'paragraph',
                        source: 'Hello, \t',
                        children: [
                            {
                                type: 'text',
                                source: 'Hello,',
                                content: 'Hello,',
                            },
                        ],
                    },
                    {
                        type: 'paragraph',
                        source: 'world!',
                        children: [
                            {
                                type: 'text',
                                source: 'world!',
                                content: 'world!',
                            },
                        ],
                    },
                ],
            },
        },
        'blank line of spaces': {
            input: 'Hello,\n   \nworld!',
            output: {
                type: 'fragment',
                source: 'Hello,\n   \nworld!',
                children: [
                    {
                        type: 'paragraph',
                        source: 'Hello,',
                        children: [
                            {
                                type: 'text',
                                source: 'Hello,',
                                content: 'Hello,',
                            },
                        ],
                    },
                    {
                        type: 'paragraph',
                        source: 'world!',
                        children: [
                            {
                                type: 'text',
                                source: 'world!',
                                content: 'world!',
                            },
                        ],
                    },
                ],
            },
        },
        'blank line of tabs': {
            input: 'Hello,\n\t\t\nworld!',
            output: {
                type: 'fragment',
                source: 'Hello,\n\t\t\nworld!',
                children: [
                    {
                        type: 'paragraph',
                        source: 'Hello,',
                        children: [
                            {
                                type: 'text',
                                source: 'Hello,',
                                content: 'Hello,',
                            },
                        ],
                    },
                    {
                        type: 'paragraph',
                        source: 'world!',
                        children: [
                            {
                                type: 'text',
                                source: 'world!',
                                content: 'world!',
                            },
                        ],
                    },
                ],
            },
        },
        'blank lines of spaces before a paragraph': {
            input: 'Hello,\n \n  \n   world!',
            output: {
                type: 'fragment',
                source: 'Hello,\n \n  \n   world!',
                children: [
                    {
                        type: 'paragraph',
                        source: 'Hello,',
                        children: [
                            {
                                type: 'text',
                                source: 'Hello,',
                                content: 'Hello,',
                            },
                        ],
                    },
                    {
                        type: 'paragraph',
                        source: 'world!',
                        children: [
                            {
                                type: 'text',
                                source: 'world!',
                                content: 'world!',
                            },
                        ],
                    },
                ],
            },
        },
        'paragraph after blank lines of spaces': {
            input: '  \n \t\nHello, world!',
            output: {
                type: 'text',
                source: 'Hello, world!',
                content: 'Hello, world!',
            },
        },
        'inline code across indented lines': {
            input: '`Hello,\n   world!`',
            output: {
                type: 'code',
                source: '`Hello,\n   world!`',
                content: 'Hello, world!',
            },
        },
        'inline code with spaces before a line ending': {
            input: '`Hello,  \nworld!`',
            output: {
                type: 'code',
                source: '`Hello,  \nworld!`',
                content: 'Hello,   world!',
            },
        },
        'inline code with a tab before a line ending': {
            input: '`Hello,\t\n\tworld!`',
            output: {
                type: 'code',
                source: '`Hello,\t\n\tworld!`',
                content: 'Hello,\t world!',
            },
        },
        'inline code across a blank line of spaces': {
            input: '`Hello,\n  \nworld!`',
            output: {
                type: 'fragment',
                source: '`Hello,\n  \nworld!`',
                children: [
                    {
                        type: 'paragraph',
                        source: '`Hello,',
                        children: [
                            {
                                type: 'text',
                                source: '`Hello,',
                                content: '`Hello,',
                            },
                        ],
                    },
                    {
                        type: 'paragraph',
                        source: 'world!`',
                        children: [
                            {
                                type: 'text',
                                source: 'world!`',
                                content: 'world!`',
                            },
                        ],
                    },
                ],
            },
        },
        'link with a title across indented lines': {
            input: '[Hello](a "x\n   y")',
            output: {
                type: 'link',
                source: '[Hello](a "x\n   y")',
                href: 'a',
                title: 'x\ny',
                children: {
                    type: 'text',
                    source: 'Hello',
                    content: 'Hello',
                },
            },
        },
        'link with a title across a blank line of spaces': {
            input: '[Hello](a "x\n  \ny")',
            output: {
                type: 'fragment',
                source: '[Hello](a "x\n  \ny")',
                children: [
                    {
                        type: 'paragraph',
                        source: '[Hello](a "x',
                        children: [
                            {
                                type: 'text',
                                source: '[Hello](a "x',
                                content: '[Hello](a "x',
                            },
                        ],
                    },
                    {
                        type: 'paragraph',
                        source: 'y")',
                        children: [
                            {
                                type: 'text',
                                source: 'y")',
                                content: 'y")',
                            },
                        ],
                    },
                ],
            },
        },
        'link with a destination after an indented line': {
            input: '[Hello](\n   a)',
            output: {
                type: 'link',
                source: '[Hello](\n   a)',
                href: 'a',
                children: {
                    type: 'text',
                    source: 'Hello',
                    content: 'Hello',
                },
            },
        },
        'link across a blank line of spaces': {
            input: '[Hello,\n  \nworld](a)',
            output: {
                type: 'fragment',
                source: '[Hello,\n  \nworld](a)',
                children: [
                    {
                        type: 'paragraph',
                        source: '[Hello,',
                        children: [
                            {
                                type: 'text',
                                source: '[Hello,',
                                content: '[Hello,',
                            },
                        ],
                    },
                    {
                        type: 'paragraph',
                        source: 'world](a)',
                        children: [
                            {
                                type: 'text',
                                source: 'world](a)',
                                content: 'world](a)',
                            },
                        ],
                    },
                ],
            },
        },
        'non-breaking spaces around a paragraph': {
            input: ' Hello, world! ',
            output: {
                type: 'text',
                source: ' Hello, world! ',
                content: ' Hello, world! ',
            },
        },
        strike: {
            input: 'Hello, ~~world~~!',
            output: {
                type: 'fragment',
                source: 'Hello, ~~world~~!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'strike',
                        source: '~~world~~',
                        children: {
                            type: 'text',
                            source: 'world',
                            content: 'world',
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'strike with single tildes': {
            input: 'Hello, ~world~!',
            output: {
                type: 'fragment',
                source: 'Hello, ~world~!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'strike',
                        source: '~world~',
                        children: {
                            type: 'text',
                            source: 'world',
                            content: 'world',
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'strike with tildes of different lengths': {
            input: 'Hello, ~~world~!',
            output: {
                type: 'text',
                source: 'Hello, ~~world~!',
                content: 'Hello, ~~world~!',
            },
        },
        'strike with three tildes': {
            input: 'Hello, ~~~world~~~!',
            output: {
                type: 'text',
                source: 'Hello, ~~~world~~~!',
                content: 'Hello, ~~~world~~~!',
            },
        },
        'italic next to a tilde': {
            input: 'Hello, *world~*!',
            output: {
                type: 'fragment',
                source: 'Hello, *world~*!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'italic',
                        source: '*world~*',
                        children: {
                            type: 'text',
                            source: 'world~',
                            content: 'world~',
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'strike around tildes of different lengths': {
            input: 'Hello, ~~a ~b~~ c~~!',
            output: {
                type: 'fragment',
                source: 'Hello, ~~a ~b~~ c~~!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'strike',
                        source: '~~a ~b~~ c~~',
                        children: {
                            type: 'text',
                            source: 'a ~b~~ c',
                            content: 'a ~b~~ c',
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'emphasis between tildes of different lengths': {
            input: 'Hello, ~a *b c~~ d* e!',
            output: {
                type: 'text',
                source: 'Hello, ~a *b c~~ d* e!',
                content: 'Hello, ~a *b c~~ d* e!',
            },
        },
        'strike with start delimited escaped': {
            input: 'Hello, \\~~world~~!',
            output: {
                type: 'text',
                source: 'Hello, \\~~world~~!',
                content: 'Hello, ~~world~~!',
            },
        },
        'strike with end delimited escaped': {
            input: 'Hello, ~~world\\~~!',
            output: {
                type: 'text',
                source: 'Hello, ~~world\\~~!',
                content: 'Hello, ~~world~~!',
            },
        },
        'strike with escaped asterisk': {
            input: 'Hello, ~~wor\\~\\~ld~~!',
            output: {
                type: 'fragment',
                source: 'Hello, ~~wor\\~\\~ld~~!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'strike',
                        source: '~~wor\\~\\~ld~~',
                        children: {
                            type: 'text',
                            source: 'wor\\~\\~ld',
                            content: 'wor~~ld',
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'strike with newline': {
            input: 'Hello, ~~\nworld~~!',
            output: {
                type: 'text',
                source: 'Hello, ~~\nworld~~!',
                content: 'Hello, ~~\nworld~~!',
            },
        },
        'code (single backtick)': {
            input: 'Hello, `world`!',
            output: {
                type: 'fragment',
                source: 'Hello, `world`!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'code',
                        source: '`world`',
                        content: 'world',
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'code with trailing and leading whitespace (single backtick)': {
            input: 'Hello, ` world `!',
            output: {
                type: 'fragment',
                source: 'Hello, ` world `!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'code',
                        source: '` world `',
                        content: 'world',
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'code with start delimited escaped (single backtick)': {
            input: 'Hello, \\`world`!',
            output: {
                type: 'text',
                source: 'Hello, \\`world`!',
                content: 'Hello, `world`!',
            },
        },
        'code with end delimited escaped (single backtick)': {
            input: 'Hello, `world\\`!',
            output: {
                type: 'fragment',
                source: 'Hello, `world\\`!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'code',
                        source: '`world\\`',
                        content: 'world\\',
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'code with escaped backtick (single backtick)': {
            input: 'Hello, `wor\\`ld`!',
            output: {
                type: 'fragment',
                source: 'Hello, `wor\\`ld`!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'code',
                        source: '`wor\\`',
                        content: 'wor\\',
                    },
                    {
                        type: 'text',
                        source: 'ld`!',
                        content: 'ld`!',
                    },
                ],
            },
        },
        'code (double backtick)': {
            input: 'Hello, ``world``!',
            output: {
                type: 'fragment',
                source: 'Hello, ``world``!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'code',
                        source: '``world``',
                        content: 'world',
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'code with trailing and leading whitespace (double backtick)': {
            input: 'Hello, `` world ``!',
            output: {
                type: 'fragment',
                source: 'Hello, `` world ``!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'code',
                        source: '`` world ``',
                        content: 'world',
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'code with start delimited escaped (double backtick)': {
            input: 'Hello, \\``world``!',
            output: {
                type: 'text',
                source: 'Hello, \\``world``!',
                content: 'Hello, ``world``!',
            },
        },
        'code with end delimited escaped (double backtick)': {
            input: 'Hello, ``world\\``!',
            output: {
                type: 'fragment',
                source: 'Hello, ``world\\``!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'code',
                        source: '``world\\``',
                        content: 'world\\',
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'code with escaped backtick (double backtick)': {
            input: 'Hello, ``wor\\`ld``!',
            output: {
                type: 'fragment',
                source: 'Hello, ``wor\\`ld``!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'code',
                        source: '``wor\\`ld``',
                        content: 'wor\\`ld',
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'code with unescaped backtick (double backtick)': {
            input: 'Hello, ``wor`ld``!',
            output: {
                type: 'fragment',
                source: 'Hello, ``wor`ld``!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'code',
                        source: '``wor`ld``',
                        content: 'wor`ld',
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'code with a carriage return and a line feed': {
            input: 'Hello, `a\r\nb`!',
            output: {
                type: 'fragment',
                source: 'Hello, `a\r\nb`!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'code',
                        source: '`a\r\nb`',
                        content: 'a b',
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'code with unclosed backticks': {
            input: 'Hello, ``a`!',
            output: {
                type: 'text',
                source: 'Hello, ``a`!',
                content: 'Hello, ``a`!',
            },
        },
        'code holding backticks between spaces': {
            input: 'Hello, `` `a` ``!',
            output: {
                type: 'fragment',
                source: 'Hello, `` `a` ``!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'code',
                        source: '`` `a` ``',
                        content: '`a`',
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'code of spaces': {
            input: 'Hello, `  `!',
            output: {
                type: 'fragment',
                source: 'Hello, `  `!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'code',
                        source: '`  `',
                        content: '  ',
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'code with different numbers of backticks': {
            input: 'Hello, `a` ```b```!',
            output: {
                type: 'fragment',
                source: 'Hello, `a` ```b```!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'code',
                        source: '`a`',
                        content: 'a',
                    },
                    {
                        type: 'text',
                        source: ' ',
                        content: ' ',
                    },
                    {
                        type: 'code',
                        source: '```b```',
                        content: 'b',
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'code with newline': {
            input: 'Hello, `\nworld`!',
            output: {
                type: 'fragment',
                source: 'Hello, `\nworld`!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'code',
                        source: '`\nworld`',
                        content: ' world',
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        link: {
            input: 'Hello, [world](image.png)!',
            output: {
                type: 'fragment',
                source: 'Hello, [world](image.png)!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'link',
                        source: '[world](image.png)',
                        href: 'image.png',
                        children: {
                            type: 'text',
                            source: 'world',
                            content: 'world',
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'link with spaces': {
            input: 'Hello, [world]( image.png )!',
            output: {
                type: 'fragment',
                source: 'Hello, [world]( image.png )!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'link',
                        source: '[world]( image.png )',
                        href: 'image.png',
                        children: {
                            type: 'text',
                            source: 'world',
                            content: 'world',
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'code with three backticks': {
            input: 'Hello, ```world```!',
            output: {
                type: 'fragment',
                source: 'Hello, ```world```!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'code',
                        source: '```world```',
                        content: 'world',
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'fenced code unbalanced (unsupported)': {
            input: 'Hello, ``world```!',
            output: {
                type: 'text',
                source: 'Hello, ``world```!',
                content: 'Hello, ``world```!',
            },
        },
        'link with start delimiter escaped': {
            input: 'Hello, \\[world](image.png)!',
            output: {
                type: 'text',
                source: 'Hello, \\[world](image.png)!',
                content: 'Hello, [world](image.png)!',
            },
        },
        'link with escaped left bracket': {
            input: 'Hello, [wor\\[ld](image.png)!',
            output: {
                type: 'fragment',
                source: 'Hello, [wor\\[ld](image.png)!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'link',
                        source: '[wor\\[ld](image.png)',
                        href: 'image.png',
                        children: {
                            type: 'text',
                            source: 'wor\\[ld',
                            content: 'wor[ld',
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'link with escaped right bracket': {
            input: 'Hello, [wor\\]ld](image.png)!',
            output: {
                type: 'fragment',
                source: 'Hello, [wor\\]ld](image.png)!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'link',
                        source: '[wor\\]ld](image.png)',
                        href: 'image.png',
                        children: {
                            type: 'text',
                            source: 'wor\\]ld',
                            content: 'wor]ld',
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'link with escaped left parenthesis': {
            input: 'Hello, [world](https://\\(example.com)!',
            output: {
                type: 'fragment',
                source: 'Hello, [world](https://\\(example.com)!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'link',
                        source: '[world](https://\\(example.com)',
                        href: 'https://(example.com',
                        children: {
                            type: 'text',
                            source: 'world',
                            content: 'world',
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'link with escaped right parenthesis': {
            input: 'Hello, [world](image.png\\))!',
            output: {
                type: 'fragment',
                source: 'Hello, [world](image.png\\))!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'link',
                        source: '[world](image.png\\))',
                        href: 'image.png)',
                        children: {
                            type: 'text',
                            source: 'world',
                            content: 'world',
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'link with formatted text': {
            input: 'Hello, [**world**](image.png)!',
            output: {
                type: 'fragment',
                source: 'Hello, [**world**](image.png)!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'link',
                        source: '[**world**](image.png)',
                        href: 'image.png',
                        children: {
                            type: 'bold',
                            source: '**world**',
                            children: {
                                type: 'text',
                                source: 'world',
                                content: 'world',
                            },
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'link with title': {
            input: 'Hello, [world](image.png "The world")!',
            output: {
                type: 'fragment',
                source: 'Hello, [world](image.png "The world")!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'link',
                        source: '[world](image.png "The world")',
                        href: 'image.png',
                        title: 'The world',
                        children: {
                            type: 'text',
                            source: 'world',
                            content: 'world',
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'link with title and escaped quote': {
            input: 'Hello, [world](image.png "The \\"world\\"")!',
            output: {
                type: 'fragment',
                source: 'Hello, [world](image.png "The \\"world\\"")!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'link',
                        source: '[world](image.png "The \\"world\\"")',
                        href: 'image.png',
                        title: 'The "world"',
                        children: {
                            type: 'text',
                            source: 'world',
                            content: 'world',
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        image: {
            input: 'Hello, ![world](image.png)!',
            output: {
                type: 'fragment',
                source: 'Hello, ![world](image.png)!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'image',
                        source: '![world](image.png)',
                        src: 'image.png',
                        alt: 'world',
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'image with start delimiter escaped': {
            input: 'Hello, \\![world](image.png)!',
            output: {
                type: 'fragment',
                source: 'Hello, \\![world](image.png)!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, \\!',
                        content: 'Hello, !',
                    },
                    {
                        type: 'link',
                        source: '[world](image.png)',
                        href: 'image.png',
                        children: {
                            type: 'text',
                            source: 'world',
                            content: 'world',
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'image with escaped left bracket': {
            input: 'Hello, ![wor\\[ld](image.png)!',
            output: {
                type: 'fragment',
                source: 'Hello, ![wor\\[ld](image.png)!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'image',
                        source: '![wor\\[ld](image.png)',
                        src: 'image.png',
                        alt: 'wor[ld',
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'image with escaped right bracket': {
            input: 'Hello, ![wor\\]ld](image.png)!',
            output: {
                type: 'fragment',
                source: 'Hello, ![wor\\]ld](image.png)!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'image',
                        source: '![wor\\]ld](image.png)',
                        src: 'image.png',
                        alt: 'wor]ld',
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'image with escaped left parenthesis': {
            input: 'Hello, ![world](https://\\(example.com)!',
            output: {
                type: 'fragment',
                source: 'Hello, ![world](https://\\(example.com)!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'image',
                        source: '![world](https://\\(example.com)',
                        src: 'https://(example.com',
                        alt: 'world',
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'image with escaped right parenthesis': {
            input: 'Hello, ![world](image.png\\))!',
            output: {
                type: 'fragment',
                source: 'Hello, ![world](image.png\\))!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'image',
                        source: '![world](image.png\\))',
                        src: 'image.png)',
                        alt: 'world',
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'link with spaces and line endings around its destination': {
            input: 'Hello, [world]( \n https://croct.com \n )!',
            output: {
                type: 'fragment',
                source: 'Hello, [world]( \n https://croct.com \n )!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'link',
                        source: '[world]( \n https://croct.com \n )',
                        href: 'https://croct.com',
                        children: {
                            type: 'text',
                            source: 'world',
                            content: 'world',
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'link with a carriage return and a line feed before its destination': {
            input: 'Hello, [world](\r\nhttps://croct.com)!',
            output: {
                type: 'fragment',
                source: 'Hello, [world](\r\nhttps://croct.com)!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'link',
                        source: '[world](\r\nhttps://croct.com)',
                        href: 'https://croct.com',
                        children: {
                            type: 'text',
                            source: 'world',
                            content: 'world',
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'link with a destination in angle brackets': {
            input: 'Hello, [world](<https://croct.com/a b>)!',
            output: {
                type: 'fragment',
                source: 'Hello, [world](<https://croct.com/a b>)!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'link',
                        source: '[world](<https://croct.com/a b>)',
                        href: 'https://croct.com/a b',
                        children: {
                            type: 'text',
                            source: 'world',
                            content: 'world',
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'link with an angle bracket in angle brackets': {
            input: 'Hello, [world](<1<2>)!',
            output: {
                type: 'text',
                source: 'Hello, [world](<1<2>)!',
                content: 'Hello, [world](<1<2>)!',
            },
        },
        'link with a line ending in angle brackets': {
            input: 'Hello, [world](<1\n2>)!',
            output: {
                type: 'text',
                source: 'Hello, [world](<1\n2>)!',
                content: 'Hello, [world](<1\n2>)!',
            },
        },
        'link with an escaped angle bracket': {
            input: 'Hello, [world](<a\\>b>)!',
            output: {
                type: 'fragment',
                source: 'Hello, [world](<a\\>b>)!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'link',
                        source: '[world](<a\\>b>)',
                        href: 'a>b',
                        children: {
                            type: 'text',
                            source: 'world',
                            content: 'world',
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'link with unclosed angle brackets': {
            input: 'Hello, [world](<a)!',
            output: {
                type: 'text',
                source: 'Hello, [world](<a)!',
                content: 'Hello, [world](<a)!',
            },
        },
        'link with parentheses in its destination': {
            input: 'Hello, [world](a(b)c)!',
            output: {
                type: 'fragment',
                source: 'Hello, [world](a(b)c)!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'link',
                        source: '[world](a(b)c)',
                        href: 'a(b)c',
                        children: {
                            type: 'text',
                            source: 'world',
                            content: 'world',
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'link with unbalanced parentheses': {
            input: 'Hello, [world](a(b)!',
            output: {
                type: 'text',
                source: 'Hello, [world](a(b)!',
                content: 'Hello, [world](a(b)!',
            },
        },
        'link with escaped parentheses': {
            input: 'Hello, [world](a\\(b)!',
            output: {
                type: 'fragment',
                source: 'Hello, [world](a\\(b)!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'link',
                        source: '[world](a\\(b)',
                        href: 'a(b',
                        children: {
                            type: 'text',
                            source: 'world',
                            content: 'world',
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'link with an empty destination': {
            input: 'Hello, [world]()!',
            output: {
                type: 'fragment',
                source: 'Hello, [world]()!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'link',
                        source: '[world]()',
                        href: '',
                        children: {
                            type: 'text',
                            source: 'world',
                            content: 'world',
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'link with no destination': {
            input: 'Hello, [world](',
            output: {
                type: 'text',
                source: 'Hello, [world](',
                content: 'Hello, [world](',
            },
        },
        'link with a title in single quotes': {
            input: 'Hello, [world](a \'title\')!',
            output: {
                type: 'fragment',
                source: 'Hello, [world](a \'title\')!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'link',
                        source: '[world](a \'title\')',
                        href: 'a',
                        title: 'title',
                        children: {
                            type: 'text',
                            source: 'world',
                            content: 'world',
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'link with a title in parentheses': {
            input: 'Hello, [world](a (title))!',
            output: {
                type: 'fragment',
                source: 'Hello, [world](a (title))!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'link',
                        source: '[world](a (title))',
                        href: 'a',
                        title: 'title',
                        children: {
                            type: 'text',
                            source: 'world',
                            content: 'world',
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'link with an opening parenthesis in a title in parentheses': {
            input: 'Hello, [world](a (ti(tle))!',
            output: {
                type: 'text',
                source: 'Hello, [world](a (ti(tle))!',
                content: 'Hello, [world](a (ti(tle))!',
            },
        },
        'link with an escaped quote in its title': {
            input: 'Hello, [world](a "ti\\"tle")!',
            output: {
                type: 'fragment',
                source: 'Hello, [world](a "ti\\"tle")!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'link',
                        source: '[world](a "ti\\"tle")',
                        href: 'a',
                        title: 'ti"tle',
                        children: {
                            type: 'text',
                            source: 'world',
                            content: 'world',
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'link with a title not closed before the parenthesis': {
            input: 'Hello, [world](a "title)!',
            output: {
                type: 'text',
                source: 'Hello, [world](a "title)!',
                content: 'Hello, [world](a "title)!',
            },
        },
        'link with a title across paragraphs': {
            input: 'Hello, [world](a "ti\n\ntle")!',
            output: {
                type: 'fragment',
                source: 'Hello, [world](a "ti\n\ntle")!',
                children: [
                    {
                        type: 'paragraph',
                        source: 'Hello, [world](a "ti',
                        children: [
                            {
                                type: 'text',
                                source: 'Hello, [world](a "ti',
                                content: 'Hello, [world](a "ti',
                            },
                        ],
                    },
                    {
                        type: 'paragraph',
                        source: 'tle")!',
                        children: [
                            {
                                type: 'text',
                                source: 'tle")!',
                                content: 'tle")!',
                            },
                        ],
                    },
                ],
            },
        },
        'link with a title right after its destination': {
            input: 'Hello, [world](<1>"title")!',
            output: {
                type: 'text',
                source: 'Hello, [world](<1>"title")!',
                content: 'Hello, [world](<1>"title")!',
            },
        },
        'link in a link': {
            input: 'Hello, [a [b](c) d](e)!',
            output: {
                type: 'fragment',
                source: 'Hello, [a [b](c) d](e)!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, [a ',
                        content: 'Hello, [a ',
                    },
                    {
                        type: 'link',
                        source: '[b](c)',
                        href: 'c',
                        children: {
                            type: 'text',
                            source: 'b',
                            content: 'b',
                        },
                    },
                    {
                        type: 'text',
                        source: ' d](e)!',
                        content: ' d](e)!',
                    },
                ],
            },
        },
        'brackets in the text of a link': {
            input: 'Hello, [a [b] c](d)!',
            output: {
                type: 'fragment',
                source: 'Hello, [a [b] c](d)!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'link',
                        source: '[a [b] c](d)',
                        href: 'd',
                        children: {
                            type: 'text',
                            source: 'a [b] c',
                            content: 'a [b] c',
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'image in a link': {
            input: 'Hello, [![a](b)](c)!',
            output: {
                type: 'fragment',
                source: 'Hello, [![a](b)](c)!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'link',
                        source: '[![a](b)](c)',
                        href: 'c',
                        children: {
                            type: 'image',
                            source: '![a](b)',
                            src: 'b',
                            alt: 'a',
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'link in an image': {
            input: 'Hello, ![a [b](c)](d)!',
            output: {
                type: 'fragment',
                source: 'Hello, ![a [b](c)](d)!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'image',
                        source: '![a [b](c)](d)',
                        src: 'd',
                        alt: 'a b',
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'link in an image in a link': {
            input: 'Hello, [![a [b](c)](d)](e)!',
            output: {
                type: 'fragment',
                source: 'Hello, [![a [b](c)](d)](e)!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, [',
                        content: 'Hello, [',
                    },
                    {
                        type: 'image',
                        source: '![a [b](c)](d)',
                        src: 'd',
                        alt: 'a b',
                    },
                    {
                        type: 'text',
                        source: '](e)!',
                        content: '](e)!',
                    },
                ],
            },
        },
        'link in what an image in a link points to': {
            input: 'Hello, [![a](b[c](d))](e)!',
            output: {
                type: 'fragment',
                source: 'Hello, [![a](b[c](d))](e)!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'link',
                        source: '[![a](b[c](d))](e)',
                        href: 'e',
                        children: {
                            type: 'image',
                            source: '![a](b[c](d))',
                            src: 'b[c](d)',
                            alt: 'a',
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'link with text across lines': {
            input: 'Hello, [wor\nld](a)!',
            output: {
                type: 'fragment',
                source: 'Hello, [wor\nld](a)!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'link',
                        source: '[wor\nld](a)',
                        href: 'a',
                        children: {
                            type: 'text',
                            source: 'wor\nld',
                            content: 'wor\nld',
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'link with an escaped bracket in its text': {
            input: 'Hello, [a\\]b](c)!',
            output: {
                type: 'fragment',
                source: 'Hello, [a\\]b](c)!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'link',
                        source: '[a\\]b](c)',
                        href: 'c',
                        children: {
                            type: 'text',
                            source: 'a\\]b',
                            content: 'a]b',
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'link after an escaped exclamation mark': {
            input: 'Hello, \\![a](b)!',
            output: {
                type: 'fragment',
                source: 'Hello, \\![a](b)!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, \\!',
                        content: 'Hello, !',
                    },
                    {
                        type: 'link',
                        source: '[a](b)',
                        href: 'b',
                        children: {
                            type: 'text',
                            source: 'a',
                            content: 'a',
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'link in inline code in a link': {
            input: 'Hello, [a `[b](c)` d](e)!',
            output: {
                type: 'fragment',
                source: 'Hello, [a `[b](c)` d](e)!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'link',
                        source: '[a `[b](c)` d](e)',
                        href: 'e',
                        children: {
                            type: 'fragment',
                            source: 'a `[b](c)` d',
                            children: [
                                {
                                    type: 'text',
                                    source: 'a ',
                                    content: 'a ',
                                },
                                {
                                    type: 'code',
                                    source: '`[b](c)`',
                                    content: '[b](c)',
                                },
                                {
                                    type: 'text',
                                    source: ' d',
                                    content: ' d',
                                },
                            ],
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'link with text across paragraphs': {
            input: 'Hello, [wor\n\nld](a)!',
            output: {
                type: 'fragment',
                source: 'Hello, [wor\n\nld](a)!',
                children: [
                    {
                        type: 'paragraph',
                        source: 'Hello, [wor',
                        children: [
                            {
                                type: 'text',
                                source: 'Hello, [wor',
                                content: 'Hello, [wor',
                            },
                        ],
                    },
                    {
                        type: 'paragraph',
                        source: 'ld](a)!',
                        children: [
                            {
                                type: 'text',
                                source: 'ld](a)!',
                                content: 'ld](a)!',
                            },
                        ],
                    },
                ],
            },
        },
        'autolink to a URI': {
            input: 'Visit <https://croct.com>!',
            output: {
                type: 'fragment',
                source: 'Visit <https://croct.com>!',
                children: [
                    {
                        type: 'text',
                        source: 'Visit ',
                        content: 'Visit ',
                    },
                    {
                        type: 'link',
                        source: '<https://croct.com>',
                        href: 'https://croct.com',
                        children: {
                            type: 'text',
                            source: 'https://croct.com',
                            content: 'https://croct.com',
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'autolink to an email address': {
            input: 'Write to <hello@croct.com>!',
            output: {
                type: 'fragment',
                source: 'Write to <hello@croct.com>!',
                children: [
                    {
                        type: 'text',
                        source: 'Write to ',
                        content: 'Write to ',
                    },
                    {
                        type: 'link',
                        source: '<hello@croct.com>',
                        href: 'mailto:hello@croct.com',
                        children: {
                            type: 'text',
                            source: 'hello@croct.com',
                            content: 'hello@croct.com',
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'autolink with the mailto scheme': {
            input: '<mailto:hello@croct.com>',
            output: {
                type: 'link',
                source: '<mailto:hello@croct.com>',
                href: 'mailto:hello@croct.com',
                children: {
                    type: 'text',
                    source: 'mailto:hello@croct.com',
                    content: 'mailto:hello@croct.com',
                },
            },
        },
        'autolink with an uppercase scheme': {
            input: '<HTTPS://CROCT.COM>',
            output: {
                type: 'link',
                source: '<HTTPS://CROCT.COM>',
                href: 'HTTPS://CROCT.COM',
                children: {
                    type: 'text',
                    source: 'HTTPS://CROCT.COM',
                    content: 'HTTPS://CROCT.COM',
                },
            },
        },
        'autolink with nothing after its scheme': {
            input: '<ab:>',
            output: {
                type: 'link',
                source: '<ab:>',
                href: 'ab:',
                children: {
                    type: 'text',
                    source: 'ab:',
                    content: 'ab:',
                },
            },
        },
        'autolink with pluses, periods and hyphens in its scheme': {
            input: '<a+b.c-d:x>',
            output: {
                type: 'link',
                source: '<a+b.c-d:x>',
                href: 'a+b.c-d:x',
                children: {
                    type: 'text',
                    source: 'a+b.c-d:x',
                    content: 'a+b.c-d:x',
                },
            },
        },
        'autolink with the longest scheme': {
            input: '<abcdefghijklmnopqrstuvwxyzabcdef:x>',
            output: {
                type: 'link',
                source: '<abcdefghijklmnopqrstuvwxyzabcdef:x>',
                href: 'abcdefghijklmnopqrstuvwxyzabcdef:x',
                children: {
                    type: 'text',
                    source: 'abcdefghijklmnopqrstuvwxyzabcdef:x',
                    content: 'abcdefghijklmnopqrstuvwxyzabcdef:x',
                },
            },
        },
        'angle brackets with too long a scheme': {
            input: '<abcdefghijklmnopqrstuvwxyzabcdefg:x>',
            output: {
                type: 'text',
                source: '<abcdefghijklmnopqrstuvwxyzabcdefg:x>',
                content: '<abcdefghijklmnopqrstuvwxyzabcdefg:x>',
            },
        },
        'angle brackets with a scheme of one letter': {
            input: '<a:b>',
            output: {
                type: 'text',
                source: '<a:b>',
                content: '<a:b>',
            },
        },
        'angle brackets with a scheme starting with a digit': {
            input: '<1a:x>',
            output: {
                type: 'text',
                source: '<1a:x>',
                content: '<1a:x>',
            },
        },
        'angle brackets with a space in a URI': {
            input: '<ab:c d>',
            output: {
                type: 'text',
                source: '<ab:c d>',
                content: '<ab:c d>',
            },
        },
        'angle brackets with a line ending in a URI': {
            input: '<https://a\nb>',
            output: {
                type: 'text',
                source: '<https://a\nb>',
                content: '<https://a\nb>',
            },
        },
        'angle brackets with a control character in a URI': {
            input: '<https://ab>',
            output: {
                type: 'text',
                source: '<https://ab>',
                content: '<https://ab>',
            },
        },
        'angle brackets with an angle bracket in a URI': {
            input: '<https://a<1>',
            output: {
                type: 'text',
                source: '<https://a<1>',
                content: '<https://a<1>',
            },
        },
        'angle brackets left open': {
            input: '<https://a',
            output: {
                type: 'text',
                source: '<https://a',
                content: '<https://a',
            },
        },
        'autolink with a non-breaking space': {
            input: '<https://a b>',
            output: {
                type: 'link',
                source: '<https://a b>',
                href: 'https://a b',
                children: {
                    type: 'text',
                    source: 'https://a b',
                    content: 'https://a b',
                },
            },
        },
        'autolink with a backslash': {
            input: '<https://a\\*b>',
            output: {
                type: 'link',
                source: '<https://a\\*b>',
                href: 'https://a\\*b',
                children: {
                    type: 'text',
                    source: 'https://a\\*b',
                    content: 'https://a\\*b',
                },
            },
        },
        'autolink with a backslash before its closing bracket': {
            input: '<https://a\\>b>',
            output: {
                type: 'fragment',
                source: '<https://a\\>b>',
                children: [
                    {
                        type: 'link',
                        source: '<https://a\\>',
                        href: 'https://a\\',
                        children: {
                            type: 'text',
                            source: 'https://a\\',
                            content: 'https://a\\',
                        },
                    },
                    {
                        type: 'text',
                        source: 'b>',
                        content: 'b>',
                    },
                ],
            },
        },
        'escaped autolink': {
            input: '\\<https://a>',
            output: {
                type: 'text',
                source: '\\<https://a>',
                content: '<https://a>',
            },
        },
        'autolink in angle brackets': {
            input: '<<https://a>>',
            output: {
                type: 'fragment',
                source: '<<https://a>>',
                children: [
                    {
                        type: 'text',
                        source: '<',
                        content: '<',
                    },
                    {
                        type: 'link',
                        source: '<https://a>',
                        href: 'https://a',
                        children: {
                            type: 'text',
                            source: 'https://a',
                            content: 'https://a',
                        },
                    },
                    {
                        type: 'text',
                        source: '>',
                        content: '>',
                    },
                ],
            },
        },
        'autolink with delimiters of emphasis': {
            input: '*<https://a*b>*',
            output: {
                type: 'italic',
                source: '*<https://a*b>*',
                children: {
                    type: 'link',
                    source: '<https://a*b>',
                    href: 'https://a*b',
                    children: {
                        type: 'text',
                        source: 'https://a*b',
                        content: 'https://a*b',
                    },
                },
            },
        },
        'autolink in inline code': {
            input: '`<https://a`>`',
            output: {
                type: 'fragment',
                source: '`<https://a`>`',
                children: [
                    {
                        type: 'code',
                        source: '`<https://a`',
                        content: '<https://a',
                    },
                    {
                        type: 'text',
                        source: '>`',
                        content: '>`',
                    },
                ],
            },
        },
        'inline code in an autolink': {
            input: '<https://a`b>`',
            output: {
                type: 'fragment',
                source: '<https://a`b>`',
                children: [
                    {
                        type: 'link',
                        source: '<https://a`b>',
                        href: 'https://a`b',
                        children: {
                            type: 'text',
                            source: 'https://a`b',
                            content: 'https://a`b',
                        },
                    },
                    {
                        type: 'text',
                        source: '`',
                        content: '`',
                    },
                ],
            },
        },
        'autolink in a link': {
            input: '[a <https://b> c](d)',
            output: {
                type: 'link',
                source: '[a <https://b> c](d)',
                href: 'd',
                children: {
                    type: 'fragment',
                    source: 'a <https://b> c',
                    children: [
                        {
                            type: 'text',
                            source: 'a ',
                            content: 'a ',
                        },
                        {
                            type: 'link',
                            source: '<https://b>',
                            href: 'https://b',
                            children: {
                                type: 'text',
                                source: 'https://b',
                                content: 'https://b',
                            },
                        },
                        {
                            type: 'text',
                            source: ' c',
                            content: ' c',
                        },
                    ],
                },
            },
        },
        'autolink over the end of the text of a link': {
            input: '[x<https://a](b)>',
            output: {
                type: 'fragment',
                source: '[x<https://a](b)>',
                children: [
                    {
                        type: 'text',
                        source: '[x',
                        content: '[x',
                    },
                    {
                        type: 'link',
                        source: '<https://a](b)>',
                        href: 'https://a](b)',
                        children: {
                            type: 'text',
                            source: 'https://a](b)',
                            content: 'https://a](b)',
                        },
                    },
                ],
            },
        },
        'autolink with a closing bracket in a link': {
            input: '[<https://a]>](b)',
            output: {
                type: 'link',
                source: '[<https://a]>](b)',
                href: 'b',
                children: {
                    type: 'link',
                    source: '<https://a]>',
                    href: 'https://a]',
                    children: {
                        type: 'text',
                        source: 'https://a]',
                        content: 'https://a]',
                    },
                },
            },
        },
        'autolink as what a link points to': {
            input: '[a](<https://b>)',
            output: {
                type: 'link',
                source: '[a](<https://b>)',
                href: 'https://b',
                children: {
                    type: 'text',
                    source: 'a',
                    content: 'a',
                },
            },
        },
        'autolink in an image': {
            input: '![a <b@c.d>](e)',
            output: {
                type: 'image',
                source: '![a <b@c.d>](e)',
                src: 'e',
                alt: 'a b@c.d',
            },
        },
        'autolink to an email address with every character allowed': {
            input: '<a!#$%&\'*+/=?^_`{|}~-@b.c>',
            output: {
                type: 'link',
                source: '<a!#$%&\'*+/=?^_`{|}~-@b.c>',
                href: 'mailto:a!#$%&\'*+/=?^_`{|}~-@b.c',
                children: {
                    type: 'text',
                    source: 'a!#$%&\'*+/=?^_`{|}~-@b.c',
                    content: 'a!#$%&\'*+/=?^_`{|}~-@b.c',
                },
            },
        },
        'autolink to an email address with periods and hyphens': {
            input: '<a.b-c@d-e.f>',
            output: {
                type: 'link',
                source: '<a.b-c@d-e.f>',
                href: 'mailto:a.b-c@d-e.f',
                children: {
                    type: 'text',
                    source: 'a.b-c@d-e.f',
                    content: 'a.b-c@d-e.f',
                },
            },
        },
        'autolink to an email address without a period': {
            input: '<a@b>',
            output: {
                type: 'link',
                source: '<a@b>',
                href: 'mailto:a@b',
                children: {
                    type: 'text',
                    source: 'a@b',
                    content: 'a@b',
                },
            },
        },
        'autolink to an email address with the longest label': {
            input: '<a@bcdefghijklmnopqrstuvwxyzabcdefghijklmnopqrstuvwxyzabcdefghijkl.c>',
            output: {
                type: 'link',
                source: '<a@bcdefghijklmnopqrstuvwxyzabcdefghijklmnopqrstuvwxyzabcdefghijkl.c>',
                href: 'mailto:a@bcdefghijklmnopqrstuvwxyzabcdefghijklmnopqrstuvwxyzabcdefghijkl.c',
                children: {
                    type: 'text',
                    source: 'a@bcdefghijklmnopqrstuvwxyzabcdefghijklmnopqrstuvwxyzabcdefghijkl.c',
                    content: 'a@bcdefghijklmnopqrstuvwxyzabcdefghijklmnopqrstuvwxyzabcdefghijkl.c',
                },
            },
        },
        'angle brackets with too long a label': {
            input: '<a@bcdefghijklmnopqrstuvwxyzabcdefghijklmnopqrstuvwxyzabcdefghijklm.c>',
            output: {
                type: 'text',
                source: '<a@bcdefghijklmnopqrstuvwxyzabcdefghijklmnopqrstuvwxyzabcdefghijklm.c>',
                content: '<a@bcdefghijklmnopqrstuvwxyzabcdefghijklmnopqrstuvwxyzabcdefghijklm.c>',
            },
        },
        'angle brackets with a label starting with a hyphen': {
            input: '<a@-b.c>',
            output: {
                type: 'text',
                source: '<a@-b.c>',
                content: '<a@-b.c>',
            },
        },
        'angle brackets with a label ending with a hyphen': {
            input: '<a@b-.c>',
            output: {
                type: 'text',
                source: '<a@b-.c>',
                content: '<a@b-.c>',
            },
        },
        'angle brackets with an empty label': {
            input: '<a@b..c>',
            output: {
                type: 'text',
                source: '<a@b..c>',
                content: '<a@b..c>',
            },
        },
        'angle brackets with a domain ending with a period': {
            input: '<a@b.c.>',
            output: {
                type: 'text',
                source: '<a@b.c.>',
                content: '<a@b.c.>',
            },
        },
        'angle brackets with an underscore in a domain': {
            input: '<a@b_c.d>',
            output: {
                type: 'text',
                source: '<a@b_c.d>',
                content: '<a@b_c.d>',
            },
        },
        'angle brackets with nothing before an at sign': {
            input: '<@b.c>',
            output: {
                type: 'text',
                source: '<@b.c>',
                content: '<@b.c>',
            },
        },
        'angle brackets with a parenthesis before an at sign': {
            input: '<a(b@c.d>',
            output: {
                type: 'text',
                source: '<a(b@c.d>',
                content: '<a(b@c.d>',
            },
        },
        'italic between curly quotes': {
            input: '“_hello_”',
            output: {
                type: 'fragment',
                source: '“_hello_”',
                children: [
                    {
                        type: 'text',
                        source: '“',
                        content: '“',
                    },
                    {
                        type: 'italic',
                        source: '_hello_',
                        children: {
                            type: 'text',
                            source: 'hello',
                            content: 'hello',
                        },
                    },
                    {
                        type: 'text',
                        source: '”',
                        content: '”',
                    },
                ],
            },
        },
        'italic before a dash': {
            input: '_a_—',
            output: {
                type: 'fragment',
                source: '_a_—',
                children: [
                    {
                        type: 'italic',
                        source: '_a_',
                        children: {
                            type: 'text',
                            source: 'a',
                            content: 'a',
                        },
                    },
                    {
                        type: 'text',
                        source: '—',
                        content: '—',
                    },
                ],
            },
        },
        'italic after a dash': {
            input: '—_a_',
            output: {
                type: 'fragment',
                source: '—_a_',
                children: [
                    {
                        type: 'text',
                        source: '—',
                        content: '—',
                    },
                    {
                        type: 'italic',
                        source: '_a_',
                        children: {
                            type: 'text',
                            source: 'a',
                            content: 'a',
                        },
                    },
                ],
            },
        },
        'underscores between symbols in a word': {
            input: 'a_€_b',
            output: {
                type: 'text',
                source: 'a_€_b',
                content: 'a_€_b',
            },
        },
        'italic between guillemets': {
            input: '«*a*»',
            output: {
                type: 'fragment',
                source: '«*a*»',
                children: [
                    {
                        type: 'text',
                        source: '«',
                        content: '«',
                    },
                    {
                        type: 'italic',
                        source: '*a*',
                        children: {
                            type: 'text',
                            source: 'a',
                            content: 'a',
                        },
                    },
                    {
                        type: 'text',
                        source: '»',
                        content: '»',
                    },
                ],
            },
        },
        'strikethrough of a symbol between letters': {
            input: 'a~€~b',
            output: {
                type: 'fragment',
                source: 'a~€~b',
                children: [
                    {
                        type: 'text',
                        source: 'a',
                        content: 'a',
                    },
                    {
                        type: 'strike',
                        source: '~€~',
                        children: {
                            type: 'text',
                            source: '€',
                            content: '€',
                        },
                    },
                    {
                        type: 'text',
                        source: 'b',
                        content: 'b',
                    },
                ],
            },
        },
        'strikethrough between dashes': {
            input: '—~a~—',
            output: {
                type: 'fragment',
                source: '—~a~—',
                children: [
                    {
                        type: 'text',
                        source: '—',
                        content: '—',
                    },
                    {
                        type: 'strike',
                        source: '~a~',
                        children: {
                            type: 'text',
                            source: 'a',
                            content: 'a',
                        },
                    },
                    {
                        type: 'text',
                        source: '—',
                        content: '—',
                    },
                ],
            },
        },
        'link with a title across a carriage return and a line feed': {
            input: '[a](b "x\r\ny")',
            output: {
                type: 'link',
                source: '[a](b "x\r\ny")',
                href: 'b',
                title: 'x\ny',
                children: {
                    type: 'text',
                    source: 'a',
                    content: 'a',
                },
            },
        },
        'link with a title across a carriage return': {
            input: '[a](b "x\ry")',
            output: {
                type: 'link',
                source: '[a](b "x\ry")',
                href: 'b',
                title: 'x\ny',
                children: {
                    type: 'text',
                    source: 'a',
                    content: 'a',
                },
            },
        },
        'link with a backslash before a blank line in its title': {
            input: '[a](b "x\\\n\ny")',
            output: {
                type: 'fragment',
                source: '[a](b "x\\\n\ny")',
                children: [
                    {
                        type: 'paragraph',
                        source: '[a](b "x\\',
                        children: [
                            {
                                type: 'text',
                                source: '[a](b "x\\',
                                content: '[a](b "x\\',
                            },
                        ],
                    },
                    {
                        type: 'paragraph',
                        source: 'y")',
                        children: [
                            {
                                type: 'text',
                                source: 'y")',
                                content: 'y")',
                            },
                        ],
                    },
                ],
            },
        },
        'link with an escaped quote before a line ending in its title': {
            input: '[a](b "x\\"\ny")',
            output: {
                type: 'link',
                source: '[a](b "x\\"\ny")',
                href: 'b',
                title: 'x"\ny',
                children: {
                    type: 'text',
                    source: 'a',
                    content: 'a',
                },
            },
        },
        'emphasis between a letter and a guillemet': {
            input: 'a*«b*',
            output: {
                type: 'text',
                source: 'a*«b*',
                content: 'a*«b*',
            },
        },
        'image with formatted text': {
            input: 'Hello, ![**world**](image.png)!',
            output: {
                type: 'fragment',
                source: 'Hello, ![**world**](image.png)!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'image',
                        source: '![**world**](image.png)',
                        src: 'image.png',
                        alt: 'world',
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'link with image': {
            input: 'Hello, [![world](image.png)](https://example.com)!',
            output: {
                type: 'fragment',
                source: 'Hello, [![world](image.png)](https://example.com)!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'link',
                        source: '[![world](image.png)](https://example.com)',
                        href: 'https://example.com',
                        children: {
                            type: 'image',
                            source: '![world](image.png)',
                            src: 'image.png',
                            alt: 'world',
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'mixed formatting': {
            input: 'Hello, **_~~`[world](image.png)`~~_**!',
            output: {
                type: 'fragment',
                source: 'Hello, **_~~`[world](image.png)`~~_**!',
                children: [
                    {
                        type: 'text',
                        source: 'Hello, ',
                        content: 'Hello, ',
                    },
                    {
                        type: 'bold',
                        source: '**_~~`[world](image.png)`~~_**',
                        children: {
                            type: 'italic',
                            source: '_~~`[world](image.png)`~~_',
                            children: {
                                type: 'strike',
                                source: '~~`[world](image.png)`~~',
                                children: {
                                    type: 'code',
                                    source: '`[world](image.png)`',
                                    content: '[world](image.png)',
                                },
                            },
                        },
                    },
                    {
                        type: 'text',
                        source: '!',
                        content: '!',
                    },
                ],
            },
        },
        'image without its source': {
            input: '![alt]',
            output: {
                type: 'text',
                source: '![alt]',
                content: '![alt]',
            },
        },
        'image with an unclosed source': {
            input: '![alt](src',
            output: {
                type: 'text',
                source: '![alt](src',
                content: '![alt](src',
            },
        },
        'link without its target': {
            input: '[label]',
            output: {
                type: 'text',
                source: '[label]',
                content: '[label]',
            },
        },
        'link with an unclosed title': {
            input: '[label](href "title',
            output: {
                type: 'text',
                source: '[label](href "title',
                content: '[label](href "title',
            },
        },
        'link with an unclosed target': {
            input: '[label](href "title"',
            output: {
                type: 'text',
                source: '[label](href "title"',
                content: '[label](href "title"',
            },
        },
        'many unclosed brackets as text': {
            input: '['.repeat(100),
            output: {
                type: 'text',
                source: '['.repeat(100),
                content: '['.repeat(100),
            },
        },
        'many unclosed links as text': {
            input: '[a](b '.repeat(100),
            output: {
                type: 'text',
                source: '[a](b '.repeat(100).slice(0, -1),
                content: '[a](b '.repeat(100).slice(0, -1),
            },
        },
        'headings of every level': {
            input: '# One\n\n## Two\n\n### Three\n\n#### Four\n\n##### Five\n\n###### Six',
            output: {
                type: 'fragment',
                source: '# One\n\n## Two\n\n### Three\n\n#### Four\n\n##### Five\n\n###### Six',
                children: [
                    {
                        type: 'heading',
                        source: '# One',
                        level: 1,
                        children: {
                            type: 'text',
                            source: 'One',
                            content: 'One',
                        },
                    },
                    {
                        type: 'heading',
                        source: '## Two',
                        level: 2,
                        children: {
                            type: 'text',
                            source: 'Two',
                            content: 'Two',
                        },
                    },
                    {
                        type: 'heading',
                        source: '### Three',
                        level: 3,
                        children: {
                            type: 'text',
                            source: 'Three',
                            content: 'Three',
                        },
                    },
                    {
                        type: 'heading',
                        source: '#### Four',
                        level: 4,
                        children: {
                            type: 'text',
                            source: 'Four',
                            content: 'Four',
                        },
                    },
                    {
                        type: 'heading',
                        source: '##### Five',
                        level: 5,
                        children: {
                            type: 'text',
                            source: 'Five',
                            content: 'Five',
                        },
                    },
                    {
                        type: 'heading',
                        source: '###### Six',
                        level: 6,
                        children: {
                            type: 'text',
                            source: 'Six',
                            content: 'Six',
                        },
                    },
                ],
            },
        },
        'a heading with formatting and closing hashes': {
            input: '## A **bold** heading ##',
            output: {
                type: 'heading',
                source: '## A **bold** heading ##',
                level: 2,
                children: {
                    type: 'fragment',
                    source: 'A **bold** heading',
                    children: [
                        {
                            type: 'text',
                            source: 'A ',
                            content: 'A ',
                        },
                        {
                            type: 'bold',
                            source: '**bold**',
                            children: {
                                type: 'text',
                                source: 'bold',
                                content: 'bold',
                            },
                        },
                        {
                            type: 'text',
                            source: ' heading',
                            content: ' heading',
                        },
                    ],
                },
            },
        },
        'an empty heading': {
            input: '#',
            output: {
                type: 'heading',
                source: '#',
                level: 1,
                children: {
                    type: 'fragment',
                    source: '',
                    children: [],
                },
            },
        },
        'a heading of closing hashes only': {
            input: '# #',
            output: {
                type: 'heading',
                source: '# #',
                level: 1,
                children: {
                    type: 'fragment',
                    source: '',
                    children: [],
                },
            },
        },
        'a hash without a space as text': {
            input: '#hashtag',
            output: {
                type: 'text',
                source: '#hashtag',
                content: '#hashtag',
            },
        },
        'seven hashes as text': {
            input: '####### Seven',
            output: {
                type: 'text',
                source: '####### Seven',
                content: '####### Seven',
            },
        },
        'an escaped hash as text': {
            input: '\\# Not a heading',
            output: {
                type: 'text',
                source: '\\# Not a heading',
                content: '# Not a heading',
            },
        },
        'an underlined heading of level 1': {
            input: 'Title\n===',
            output: {
                type: 'heading',
                source: 'Title\n===',
                level: 1,
                children: {
                    type: 'text',
                    source: 'Title',
                    content: 'Title',
                },
            },
        },
        'an underlined heading of level 2': {
            input: 'Title\n---',
            output: {
                type: 'heading',
                source: 'Title\n---',
                level: 2,
                children: {
                    type: 'text',
                    source: 'Title',
                    content: 'Title',
                },
            },
        },
        'an underlined heading of many lines': {
            input: 'First line\n  second line\n---',
            output: {
                type: 'heading',
                source: 'First line\n  second line\n---',
                level: 2,
                children: {
                    type: 'text',
                    source: 'First line\n  second line',
                    content: 'First line\nsecond line',
                },
            },
        },
        'a rule after a blank line rather than an underline': {
            input: 'Text\n\n---',
            output: {
                type: 'fragment',
                source: 'Text\n\n---',
                children: [
                    {
                        type: 'paragraph',
                        source: 'Text',
                        children: [
                            {
                                type: 'text',
                                source: 'Text',
                                content: 'Text',
                            },
                        ],
                    },
                    {
                        type: 'rule',
                        source: '---',
                    },
                ],
            },
        },
        'a quote': {
            input: '> Quoted **text**\n> on two lines',
            output: {
                type: 'quote',
                source: '> Quoted **text**\n> on two lines',
                children: [
                    {
                        type: 'paragraph',
                        source: 'Quoted **text**\n> on two lines',
                        children: [
                            {
                                type: 'text',
                                source: 'Quoted ',
                                content: 'Quoted ',
                            },
                            {
                                type: 'bold',
                                source: '**text**',
                                children: {
                                    type: 'text',
                                    source: 'text',
                                    content: 'text',
                                },
                            },
                            {
                                type: 'text',
                                source: '\n> on two lines',
                                content: '\non two lines',
                            },
                        ],
                    },
                ],
            },
        },
        'a quote of equals signs continued by a lazy line': {
            input: '> ===\nLazy',
            output: {
                type: 'quote',
                source: '> ===\nLazy',
                children: [
                    {
                        type: 'paragraph',
                        source: '===\nLazy',
                        children: [
                            {
                                type: 'text',
                                source: '===\nLazy',
                                content: '===\nLazy',
                            },
                        ],
                    },
                ],
            },
        },
        'a quote with paragraphs and a list': {
            input: '> First\n>\n> - One\n> - Two',
            output: {
                type: 'quote',
                source: '> First\n>\n> - One\n> - Two',
                children: [
                    {
                        type: 'paragraph',
                        source: 'First',
                        children: [
                            {
                                type: 'text',
                                source: 'First',
                                content: 'First',
                            },
                        ],
                    },
                    {
                        type: 'unorderedList',
                        source: '- One\n> - Two',
                        items: [
                            {
                                type: 'listItem',
                                source: '- One',
                                children: [
                                    {
                                        type: 'text',
                                        source: 'One',
                                        content: 'One',
                                    },
                                ],
                            },
                            {
                                type: 'listItem',
                                source: '- Two',
                                children: [
                                    {
                                        type: 'text',
                                        source: 'Two',
                                        content: 'Two',
                                    },
                                ],
                            },
                        ],
                    },
                ],
            },
        },
        'a quote in a quote': {
            input: '> > Inner',
            output: {
                type: 'quote',
                source: '> > Inner',
                children: [
                    {
                        type: 'quote',
                        source: '> Inner',
                        children: [
                            {
                                type: 'paragraph',
                                source: 'Inner',
                                children: [
                                    {
                                        type: 'text',
                                        source: 'Inner',
                                        content: 'Inner',
                                    },
                                ],
                            },
                        ],
                    },
                ],
            },
        },
        'a quote continued by a line without its marker': {
            input: '> Quoted\ncontinued',
            output: {
                type: 'quote',
                source: '> Quoted\ncontinued',
                children: [
                    {
                        type: 'paragraph',
                        source: 'Quoted\ncontinued',
                        children: [
                            {
                                type: 'text',
                                source: 'Quoted\ncontinued',
                                content: 'Quoted\ncontinued',
                            },
                        ],
                    },
                ],
            },
        },
        'a quote ended by a block': {
            input: '> Quoted\n- One',
            output: {
                type: 'fragment',
                source: '> Quoted\n- One',
                children: [
                    {
                        type: 'quote',
                        source: '> Quoted',
                        children: [
                            {
                                type: 'paragraph',
                                source: 'Quoted',
                                children: [
                                    {
                                        type: 'text',
                                        source: 'Quoted',
                                        content: 'Quoted',
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        type: 'unorderedList',
                        source: '- One',
                        items: [
                            {
                                type: 'listItem',
                                source: '- One',
                                children: [
                                    {
                                        type: 'text',
                                        source: 'One',
                                        content: 'One',
                                    },
                                ],
                            },
                        ],
                    },
                ],
            },
        },
        'a quote ended by a rule': {
            input: '> Quoted\n---',
            output: {
                type: 'fragment',
                source: '> Quoted\n---',
                children: [
                    {
                        type: 'quote',
                        source: '> Quoted',
                        children: [
                            {
                                type: 'paragraph',
                                source: 'Quoted',
                                children: [
                                    {
                                        type: 'text',
                                        source: 'Quoted',
                                        content: 'Quoted',
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        type: 'rule',
                        source: '---',
                    },
                ],
            },
        },
        'a code block never closed in a quote': {
            input: '> ```\n> code\n\nAfter',
            output: {
                type: 'fragment',
                source: '> ```\n> code\n\nAfter',
                children: [
                    {
                        type: 'quote',
                        source: '> ```\n> code',
                        children: [
                            {
                                type: 'codeBlock',
                                source: '```\n> code',
                                content: 'code',
                            },
                        ],
                    },
                    {
                        type: 'paragraph',
                        source: 'After',
                        children: [
                            {
                                type: 'text',
                                source: 'After',
                                content: 'After',
                            },
                        ],
                    },
                ],
            },
        },
        'an unordered list': {
            input: '- One\n- **Two**',
            output: {
                type: 'unorderedList',
                source: '- One\n- **Two**',
                items: [
                    {
                        type: 'listItem',
                        source: '- One',
                        children: [
                            {
                                type: 'text',
                                source: 'One',
                                content: 'One',
                            },
                        ],
                    },
                    {
                        type: 'listItem',
                        source: '- **Two**',
                        children: [
                            {
                                type: 'bold',
                                source: '**Two**',
                                children: {
                                    type: 'text',
                                    source: 'Two',
                                    content: 'Two',
                                },
                            },
                        ],
                    },
                ],
            },
        },
        'lists with different bullets': {
            input: '- One\n* Two\n+ Three',
            output: {
                type: 'fragment',
                source: '- One\n* Two\n+ Three',
                children: [
                    {
                        type: 'unorderedList',
                        source: '- One',
                        items: [
                            {
                                type: 'listItem',
                                source: '- One',
                                children: [
                                    {
                                        type: 'text',
                                        source: 'One',
                                        content: 'One',
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        type: 'unorderedList',
                        source: '* Two',
                        items: [
                            {
                                type: 'listItem',
                                source: '* Two',
                                children: [
                                    {
                                        type: 'text',
                                        source: 'Two',
                                        content: 'Two',
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        type: 'unorderedList',
                        source: '+ Three',
                        items: [
                            {
                                type: 'listItem',
                                source: '+ Three',
                                children: [
                                    {
                                        type: 'text',
                                        source: 'Three',
                                        content: 'Three',
                                    },
                                ],
                            },
                        ],
                    },
                ],
            },
        },
        'lists with different delimiters': {
            input: '1. One\n2) Two',
            output: {
                type: 'fragment',
                source: '1. One\n2) Two',
                children: [
                    {
                        type: 'orderedList',
                        source: '1. One',
                        start: 1,
                        items: [
                            {
                                type: 'listItem',
                                source: '1. One',
                                children: [
                                    {
                                        type: 'text',
                                        source: 'One',
                                        content: 'One',
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        type: 'orderedList',
                        source: '2) Two',
                        start: 2,
                        items: [
                            {
                                type: 'listItem',
                                source: '2) Two',
                                children: [
                                    {
                                        type: 'text',
                                        source: 'Two',
                                        content: 'Two',
                                    },
                                ],
                            },
                        ],
                    },
                ],
            },
        },
        'an ordered list': {
            input: '3. Three\n4. Four',
            output: {
                type: 'orderedList',
                source: '3. Three\n4. Four',
                start: 3,
                items: [
                    {
                        type: 'listItem',
                        source: '3. Three',
                        children: [
                            {
                                type: 'text',
                                source: 'Three',
                                content: 'Three',
                            },
                        ],
                    },
                    {
                        type: 'listItem',
                        source: '4. Four',
                        children: [
                            {
                                type: 'text',
                                source: 'Four',
                                content: 'Four',
                            },
                        ],
                    },
                ],
            },
        },
        'a nested list': {
            input: '- One\n    - Inner\n    - Inner too\n- Two',
            output: {
                type: 'unorderedList',
                source: '- One\n    - Inner\n    - Inner too\n- Two',
                items: [
                    {
                        type: 'listItem',
                        source: '- One\n    - Inner\n    - Inner too',
                        children: [
                            {
                                type: 'text',
                                source: 'One',
                                content: 'One',
                            },
                            {
                                type: 'unorderedList',
                                source: '  - Inner\n    - Inner too',
                                items: [
                                    {
                                        type: 'listItem',
                                        source: '  - Inner',
                                        children: [
                                            {
                                                type: 'text',
                                                source: 'Inner',
                                                content: 'Inner',
                                            },
                                        ],
                                    },
                                    {
                                        type: 'listItem',
                                        source: '  - Inner too',
                                        children: [
                                            {
                                                type: 'text',
                                                source: 'Inner too',
                                                content: 'Inner too',
                                            },
                                        ],
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        type: 'listItem',
                        source: '- Two',
                        children: [
                            {
                                type: 'text',
                                source: 'Two',
                                content: 'Two',
                            },
                        ],
                    },
                ],
            },
        },
        'a loose list': {
            input: '- One\n\n- Two',
            output: {
                type: 'unorderedList',
                source: '- One\n\n- Two',
                items: [
                    {
                        type: 'listItem',
                        source: '- One',
                        children: [
                            {
                                type: 'paragraph',
                                source: 'One',
                                children: [
                                    {
                                        type: 'text',
                                        source: 'One',
                                        content: 'One',
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        type: 'listItem',
                        source: '- Two',
                        children: [
                            {
                                type: 'paragraph',
                                source: 'Two',
                                children: [
                                    {
                                        type: 'text',
                                        source: 'Two',
                                        content: 'Two',
                                    },
                                ],
                            },
                        ],
                    },
                ],
            },
        },
        'a loose list item': {
            input: '- First\n\n  Still first\n- Second',
            output: {
                type: 'unorderedList',
                source: '- First\n\n  Still first\n- Second',
                items: [
                    {
                        type: 'listItem',
                        source: '- First\n\n  Still first',
                        children: [
                            {
                                type: 'paragraph',
                                source: 'First',
                                children: [
                                    {
                                        type: 'text',
                                        source: 'First',
                                        content: 'First',
                                    },
                                ],
                            },
                            {
                                type: 'paragraph',
                                source: 'Still first',
                                children: [
                                    {
                                        type: 'text',
                                        source: 'Still first',
                                        content: 'Still first',
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        type: 'listItem',
                        source: '- Second',
                        children: [
                            {
                                type: 'paragraph',
                                source: 'Second',
                                children: [
                                    {
                                        type: 'text',
                                        source: 'Second',
                                        content: 'Second',
                                    },
                                ],
                            },
                        ],
                    },
                ],
            },
        },
        'a loose list in a tight one': {
            input: '- One\n  - Inner\n\n  - Inner too',
            output: {
                type: 'unorderedList',
                source: '- One\n  - Inner\n\n  - Inner too',
                items: [
                    {
                        type: 'listItem',
                        source: '- One\n  - Inner\n\n  - Inner too',
                        children: [
                            {
                                type: 'text',
                                source: 'One',
                                content: 'One',
                            },
                            {
                                type: 'unorderedList',
                                source: '- Inner\n\n  - Inner too',
                                items: [
                                    {
                                        type: 'listItem',
                                        source: '- Inner',
                                        children: [
                                            {
                                                type: 'paragraph',
                                                source: 'Inner',
                                                children: [
                                                    {
                                                        type: 'text',
                                                        source: 'Inner',
                                                        content: 'Inner',
                                                    },
                                                ],
                                            },
                                        ],
                                    },
                                    {
                                        type: 'listItem',
                                        source: '- Inner too',
                                        children: [
                                            {
                                                type: 'paragraph',
                                                source: 'Inner too',
                                                children: [
                                                    {
                                                        type: 'text',
                                                        source: 'Inner too',
                                                        content: 'Inner too',
                                                    },
                                                ],
                                            },
                                        ],
                                    },
                                ],
                            },
                        ],
                    },
                ],
            },
        },
        'a list item continued on the next line': {
            input: '- First\ncontinued\n- Second',
            output: {
                type: 'unorderedList',
                source: '- First\ncontinued\n- Second',
                items: [
                    {
                        type: 'listItem',
                        source: '- First\ncontinued',
                        children: [
                            {
                                type: 'text',
                                source: 'First\ncontinued',
                                content: 'First\ncontinued',
                            },
                        ],
                    },
                    {
                        type: 'listItem',
                        source: '- Second',
                        children: [
                            {
                                type: 'text',
                                source: 'Second',
                                content: 'Second',
                            },
                        ],
                    },
                ],
            },
        },
        'an empty list item': {
            input: '-\n- Second',
            output: {
                type: 'unorderedList',
                source: '-\n- Second',
                items: [
                    {
                        type: 'listItem',
                        source: '-',
                        children: [],
                    },
                    {
                        type: 'listItem',
                        source: '- Second',
                        children: [
                            {
                                type: 'text',
                                source: 'Second',
                                content: 'Second',
                            },
                        ],
                    },
                ],
            },
        },
        'a list item starting with a blank line': {
            input: '-\n  First',
            output: {
                type: 'unorderedList',
                source: '-\n  First',
                items: [
                    {
                        type: 'listItem',
                        source: '-\n  First',
                        children: [
                            {
                                type: 'text',
                                source: 'First',
                                content: 'First',
                            },
                        ],
                    },
                ],
            },
        },
        'a list item starting with two blank lines': {
            input: '-\n\n  After',
            output: {
                type: 'fragment',
                source: '-\n\n  After',
                children: [
                    {
                        type: 'unorderedList',
                        source: '-',
                        items: [
                            {
                                type: 'listItem',
                                source: '-',
                                children: [],
                            },
                        ],
                    },
                    {
                        type: 'paragraph',
                        source: '  After',
                        children: [
                            {
                                type: 'text',
                                source: 'After',
                                content: 'After',
                            },
                        ],
                    },
                ],
            },
        },
        'indented code': {
            input: '    const a = 1;',
            output: {
                type: 'codeBlock',
                source: '    const a = 1;',
                content: 'const a = 1;',
            },
        },
        'indented code with blank lines between and after': {
            input: '    a\n\n      b\n\n\nc',
            output: {
                type: 'fragment',
                source: '    a\n\n      b\n\n\nc',
                children: [
                    {
                        type: 'codeBlock',
                        source: '    a\n\n      b',
                        content: 'a\n\n  b',
                    },
                    {
                        type: 'paragraph',
                        source: 'c',
                        children: [
                            {
                                type: 'text',
                                source: 'c',
                                content: 'c',
                            },
                        ],
                    },
                ],
            },
        },
        'indented code indented with a tab': {
            input: '\ta',
            output: {
                type: 'codeBlock',
                source: '\ta',
                content: 'a',
            },
        },
        'indented code after a paragraph and a blank line': {
            input: 'a\n\n    b',
            output: {
                type: 'fragment',
                source: 'a\n\n    b',
                children: [
                    {
                        type: 'paragraph',
                        source: 'a',
                        children: [
                            {
                                type: 'text',
                                source: 'a',
                                content: 'a',
                            },
                        ],
                    },
                    {
                        type: 'codeBlock',
                        source: '    b',
                        content: 'b',
                    },
                ],
            },
        },
        'indented line continuing a paragraph': {
            input: 'a\n    b',
            output: {
                type: 'text',
                source: 'a\n    b',
                content: 'a\nb',
            },
        },
        'indented line continuing the paragraph of a quote': {
            input: '>a\n    b',
            output: {
                type: 'quote',
                source: '>a\n    b',
                children: [
                    {
                        type: 'paragraph',
                        source: 'a\n    b',
                        children: [
                            {
                                type: 'text',
                                source: 'a\n    b',
                                content: 'a\nb',
                            },
                        ],
                    },
                ],
            },
        },
        'indented code in a list item': {
            input: '- a\n\n      b',
            output: {
                type: 'unorderedList',
                source: '- a\n\n      b',
                items: [
                    {
                        type: 'listItem',
                        source: '- a\n\n      b',
                        children: [
                            {
                                type: 'paragraph',
                                source: 'a',
                                children: [
                                    {
                                        type: 'text',
                                        source: 'a',
                                        content: 'a',
                                    },
                                ],
                            },
                            {
                                type: 'codeBlock',
                                source: '    b',
                                content: 'b',
                            },
                        ],
                    },
                ],
            },
        },
        'indented code in a quote': {
            input: '>     a\nb',
            output: {
                type: 'fragment',
                source: '>     a\nb',
                children: [
                    {
                        type: 'quote',
                        source: '>     a',
                        children: [
                            {
                                type: 'codeBlock',
                                source: '    a',
                                content: 'a',
                            },
                        ],
                    },
                    {
                        type: 'paragraph',
                        source: 'b',
                        children: [
                            {
                                type: 'text',
                                source: 'b',
                                content: 'b',
                            },
                        ],
                    },
                ],
            },
        },
        'lazy line that would underline the paragraph of a quote': {
            input: '>a\n--',
            output: {
                type: 'quote',
                source: '>a\n--',
                children: [
                    {
                        type: 'paragraph',
                        source: 'a\n--',
                        children: [
                            {
                                type: 'text',
                                source: 'a\n--',
                                content: 'a\n--',
                            },
                        ],
                    },
                ],
            },
        },
        'lazy equals signs after the paragraph of a quote': {
            input: '>a\n===',
            output: {
                type: 'quote',
                source: '>a\n===',
                children: [
                    {
                        type: 'paragraph',
                        source: 'a\n===',
                        children: [
                            {
                                type: 'text',
                                source: 'a\n===',
                                content: 'a\n===',
                            },
                        ],
                    },
                ],
            },
        },
        'lazy lines after the paragraph of a quote': {
            input: '>a\n--\nb',
            output: {
                type: 'quote',
                source: '>a\n--\nb',
                children: [
                    {
                        type: 'paragraph',
                        source: 'a\n--\nb',
                        children: [
                            {
                                type: 'text',
                                source: 'a\n--\nb',
                                content: 'a\n--\nb',
                            },
                        ],
                    },
                ],
            },
        },
        'lazy line that would underline the paragraph of a list item': {
            input: '- a\n--',
            output: {
                type: 'unorderedList',
                source: '- a\n--',
                items: [
                    {
                        type: 'listItem',
                        source: '- a\n--',
                        children: [
                            {
                                type: 'text',
                                source: 'a\n--',
                                content: 'a\n--',
                            },
                        ],
                    },
                ],
            },
        },
        'empty nested quotes before text': {
            input: 'a\n>>>\na',
            output: {
                type: 'fragment',
                source: 'a\n>>>\na',
                children: [
                    {
                        type: 'paragraph',
                        source: 'a',
                        children: [
                            {
                                type: 'text',
                                source: 'a',
                                content: 'a',
                            },
                        ],
                    },
                    {
                        type: 'quote',
                        source: '>>>',
                        children: [
                            {
                                type: 'quote',
                                source: '>>',
                                children: [
                                    {
                                        type: 'quote',
                                        source: '>',
                                        children: [
                                        ],
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        type: 'paragraph',
                        source: 'a',
                        children: [
                            {
                                type: 'text',
                                source: 'a',
                                content: 'a',
                            },
                        ],
                    },
                ],
            },
        },
        'heading in a quote before text': {
            input: '> # h\nb',
            output: {
                type: 'fragment',
                source: '> # h\nb',
                children: [
                    {
                        type: 'quote',
                        source: '> # h',
                        children: [
                            {
                                type: 'heading',
                                source: '# h',
                                level: 1,
                                children: {
                                    type: 'text',
                                    source: 'h',
                                    content: 'h',
                                },
                            },
                        ],
                    },
                    {
                        type: 'paragraph',
                        source: 'b',
                        children: [
                            {
                                type: 'text',
                                source: 'b',
                                content: 'b',
                            },
                        ],
                    },
                ],
            },
        },
        'heading in a list item before text': {
            input: '- # h\nb',
            output: {
                type: 'fragment',
                source: '- # h\nb',
                children: [
                    {
                        type: 'unorderedList',
                        source: '- # h',
                        items: [
                            {
                                type: 'listItem',
                                source: '- # h',
                                children: [
                                    {
                                        type: 'heading',
                                        source: '# h',
                                        level: 1,
                                        children: {
                                            type: 'text',
                                            source: 'h',
                                            content: 'h',
                                        },
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        type: 'paragraph',
                        source: 'b',
                        children: [
                            {
                                type: 'text',
                                source: 'b',
                                content: 'b',
                            },
                        ],
                    },
                ],
            },
        },
        'fence in a quote before text': {
            input: '> ```\nb',
            output: {
                type: 'fragment',
                source: '> ```\nb',
                children: [
                    {
                        type: 'quote',
                        source: '> ```',
                        children: [
                            {
                                type: 'codeBlock',
                                source: '```',
                                content: '',
                            },
                        ],
                    },
                    {
                        type: 'paragraph',
                        source: 'b',
                        children: [
                            {
                                type: 'text',
                                source: 'b',
                                content: 'b',
                            },
                        ],
                    },
                ],
            },
        },
        'unclosed fence before a final line ending': {
            input: '```\na\n',
            output: {
                type: 'codeBlock',
                source: '```\na',
                content: 'a',
            },
        },
        'unclosed fence before blank lines': {
            input: '```\n\n',
            output: {
                type: 'codeBlock',
                source: '```\n',
                content: '',
            },
        },
        'heading in a nested quote before text': {
            input: '>>a\n>>--\nb',
            output: {
                type: 'fragment',
                source: '>>a\n>>--\nb',
                children: [
                    {
                        type: 'quote',
                        source: '>>a\n>>--',
                        children: [
                            {
                                type: 'quote',
                                source: '>a\n>>--',
                                children: [
                                    {
                                        type: 'heading',
                                        source: 'a\n>>--',
                                        level: 2,
                                        children: {
                                            type: 'text',
                                            source: 'a',
                                            content: 'a',
                                        },
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        type: 'paragraph',
                        source: 'b',
                        children: [
                            {
                                type: 'text',
                                source: 'b',
                                content: 'b',
                            },
                        ],
                    },
                ],
            },
        },
        'lazy line after the paragraph of a nested quote': {
            input: '>>a\nb',
            output: {
                type: 'quote',
                source: '>>a\nb',
                children: [
                    {
                        type: 'quote',
                        source: '>a\nb',
                        children: [
                            {
                                type: 'paragraph',
                                source: 'a\nb',
                                children: [
                                    {
                                        type: 'text',
                                        source: 'a\nb',
                                        content: 'a\nb',
                                    },
                                ],
                            },
                        ],
                    },
                ],
            },
        },
        'lazy line after a list item in a quote': {
            input: '> - a\nb',
            output: {
                type: 'quote',
                source: '> - a\nb',
                children: [
                    {
                        type: 'unorderedList',
                        source: '- a\nb',
                        items: [
                            {
                                type: 'listItem',
                                source: '- a\nb',
                                children: [
                                    {
                                        type: 'text',
                                        source: 'a\nb',
                                        content: 'a\nb',
                                    },
                                ],
                            },
                        ],
                    },
                ],
            },
        },
        'lazy lines of a nested quote within the outer one': {
            input: '>>a\n>=\na',
            output: {
                type: 'quote',
                source: '>>a\n>=\na',
                children: [
                    {
                        type: 'quote',
                        source: '>a\n>=\na',
                        children: [
                            {
                                type: 'paragraph',
                                source: 'a\n>=\na',
                                children: [
                                    {
                                        type: 'text',
                                        source: 'a\n>=\na',
                                        content: 'a\n=\na',
                                    },
                                ],
                            },
                        ],
                    },
                ],
            },
        },
        'lazy line that would underline a list item in a quote': {
            input: '>- a\n>  --\nb',
            output: {
                type: 'quote',
                source: '>- a\n>  --\nb',
                children: [
                    {
                        type: 'unorderedList',
                        source: '- a\n>  --\nb',
                        items: [
                            {
                                type: 'listItem',
                                source: '- a\n>  --\nb',
                                children: [
                                    {
                                        type: 'text',
                                        source: 'a\n>  --\nb',
                                        content: 'a\n--\nb',
                                    },
                                ],
                            },
                        ],
                    },
                ],
            },
        },
        'heading in a list item in a quote before text': {
            input: '> - a\n>   --\nc',
            output: {
                type: 'fragment',
                source: '> - a\n>   --\nc',
                children: [
                    {
                        type: 'quote',
                        source: '> - a\n>   --',
                        children: [
                            {
                                type: 'unorderedList',
                                source: '- a\n>   --',
                                items: [
                                    {
                                        type: 'listItem',
                                        source: '- a\n>   --',
                                        children: [
                                            {
                                                type: 'heading',
                                                source: 'a\n>   --',
                                                level: 2,
                                                children: {
                                                    type: 'text',
                                                    source: 'a',
                                                    content: 'a',
                                                },
                                            },
                                        ],
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        type: 'paragraph',
                        source: 'c',
                        children: [
                            {
                                type: 'text',
                                source: 'c',
                                content: 'c',
                            },
                        ],
                    },
                ],
            },
        },
        'heading in an ordered list item in a quote before text': {
            input: '> 1. a\n>    ==\nc',
            output: {
                type: 'fragment',
                source: '> 1. a\n>    ==\nc',
                children: [
                    {
                        type: 'quote',
                        source: '> 1. a\n>    ==',
                        children: [
                            {
                                type: 'orderedList',
                                source: '1. a\n>    ==',
                                start: 1,
                                items: [
                                    {
                                        type: 'listItem',
                                        source: '1. a\n>    ==',
                                        children: [
                                            {
                                                type: 'heading',
                                                source: 'a\n>    ==',
                                                level: 1,
                                                children: {
                                                    type: 'text',
                                                    source: 'a',
                                                    content: 'a',
                                                },
                                            },
                                        ],
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        type: 'paragraph',
                        source: 'c',
                        children: [
                            {
                                type: 'text',
                                source: 'c',
                                content: 'c',
                            },
                        ],
                    },
                ],
            },
        },
        'heading in a quote in a list item in a quote before text': {
            input: '> - > a\n>   > --\nc',
            output: {
                type: 'fragment',
                source: '> - > a\n>   > --\nc',
                children: [
                    {
                        type: 'quote',
                        source: '> - > a\n>   > --',
                        children: [
                            {
                                type: 'unorderedList',
                                source: '- > a\n>   > --',
                                items: [
                                    {
                                        type: 'listItem',
                                        source: '- > a\n>   > --',
                                        children: [
                                            {
                                                type: 'quote',
                                                source: '> a\n>   > --',
                                                children: [
                                                    {
                                                        type: 'heading',
                                                        source: 'a\n>   > --',
                                                        level: 2,
                                                        children: {
                                                            type: 'text',
                                                            source: 'a',
                                                            content: 'a',
                                                        },
                                                    },
                                                ],
                                            },
                                        ],
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        type: 'paragraph',
                        source: 'c',
                        children: [
                            {
                                type: 'text',
                                source: 'c',
                                content: 'c',
                            },
                        ],
                    },
                ],
            },
        },
        'lazy lines of a quote in a list item in a quote': {
            input: '> - > a\n>   --\nc',
            output: {
                type: 'quote',
                source: '> - > a\n>   --\nc',
                children: [
                    {
                        type: 'unorderedList',
                        source: '- > a\n>   --\nc',
                        items: [
                            {
                                type: 'listItem',
                                source: '- > a\n>   --\nc',
                                children: [
                                    {
                                        type: 'quote',
                                        source: '> a\n>   --\nc',
                                        children: [
                                            {
                                                type: 'paragraph',
                                                source: 'a\n>   --\nc',
                                                children: [
                                                    {
                                                        type: 'text',
                                                        source: 'a\n>   --\nc',
                                                        content: 'a\n--\nc',
                                                    },
                                                ],
                                            },
                                        ],
                                    },
                                ],
                            },
                        ],
                    },
                ],
            },
        },
        'empty list item continuing the paragraph of a quote': {
            input: '>->\n>*\na',
            output: {
                type: 'quote',
                source: '>->\n>*\na',
                children: [
                    {
                        type: 'paragraph',
                        source: '->\n>*\na',
                        children: [
                            {
                                type: 'text',
                                source: '->\n>*\na',
                                content: '->\n*\na',
                            },
                        ],
                    },
                ],
            },
        },
        'list item counting from 2 continuing the paragraph of a quote': {
            input: '>a\n>2. b\nc',
            output: {
                type: 'quote',
                source: '>a\n>2. b\nc',
                children: [
                    {
                        type: 'paragraph',
                        source: 'a\n>2. b\nc',
                        children: [
                            {
                                type: 'text',
                                source: 'a\n>2. b\nc',
                                content: 'a\n2. b\nc',
                            },
                        ],
                    },
                ],
            },
        },
        'empty list item after a lazy line of a quote': {
            input: '> a\n*',
            output: {
                type: 'fragment',
                source: '> a\n*',
                children: [
                    {
                        type: 'quote',
                        source: '> a',
                        children: [
                            {
                                type: 'paragraph',
                                source: 'a',
                                children: [
                                    {
                                        type: 'text',
                                        source: 'a',
                                        content: 'a',
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        type: 'unorderedList',
                        source: '*',
                        items: [
                            {
                                type: 'listItem',
                                source: '*',
                                children: [
                                ],
                            },
                        ],
                    },
                ],
            },
        },
        'paragraph after a heading in a list item in a quote': {
            input: '> - # h\n>     b\nc',
            output: {
                type: 'quote',
                source: '> - # h\n>     b\nc',
                children: [
                    {
                        type: 'unorderedList',
                        source: '- # h\n>     b\nc',
                        items: [
                            {
                                type: 'listItem',
                                source: '- # h\n>     b\nc',
                                children: [
                                    {
                                        type: 'heading',
                                        source: '# h',
                                        level: 1,
                                        children: {
                                            type: 'text',
                                            source: 'h',
                                            content: 'h',
                                        },
                                    },
                                    {
                                        type: 'text',
                                        source: 'b\nc',
                                        content: 'b\nc',
                                    },
                                ],
                            },
                        ],
                    },
                ],
            },
        },
        'paragraph after a blank line in a list item in a quote': {
            input: '> - a\n>\n>     b\nc',
            output: {
                type: 'quote',
                source: '> - a\n>\n>     b\nc',
                children: [
                    {
                        type: 'unorderedList',
                        source: '- a\n>\n>     b\nc',
                        items: [
                            {
                                type: 'listItem',
                                source: '- a\n>\n>     b\nc',
                                children: [
                                    {
                                        type: 'paragraph',
                                        source: 'a',
                                        children: [
                                            {
                                                type: 'text',
                                                source: 'a',
                                                content: 'a',
                                            },
                                        ],
                                    },
                                    {
                                        type: 'paragraph',
                                        source: '  b\nc',
                                        children: [
                                            {
                                                type: 'text',
                                                source: 'b\nc',
                                                content: 'b\nc',
                                            },
                                        ],
                                    },
                                ],
                            },
                        ],
                    },
                ],
            },
        },
        'fence in a list item in a quote before text': {
            input: '> - ```\n>   a\nb',
            output: {
                type: 'fragment',
                source: '> - ```\n>   a\nb',
                children: [
                    {
                        type: 'quote',
                        source: '> - ```\n>   a',
                        children: [
                            {
                                type: 'unorderedList',
                                source: '- ```\n>   a',
                                items: [
                                    {
                                        type: 'listItem',
                                        source: '- ```\n>   a',
                                        children: [
                                            {
                                                type: 'codeBlock',
                                                source: '```\n>   a',
                                                content: 'a',
                                            },
                                        ],
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        type: 'paragraph',
                        source: 'b',
                        children: [
                            {
                                type: 'text',
                                source: 'b',
                                content: 'b',
                            },
                        ],
                    },
                ],
            },
        },
        'fence closed in a list item in a quote before text': {
            input: '> - ```\n>   a\n>   ```\nb',
            output: {
                type: 'fragment',
                source: '> - ```\n>   a\n>   ```\nb',
                children: [
                    {
                        type: 'quote',
                        source: '> - ```\n>   a\n>   ```',
                        children: [
                            {
                                type: 'unorderedList',
                                source: '- ```\n>   a\n>   ```',
                                items: [
                                    {
                                        type: 'listItem',
                                        source: '- ```\n>   a\n>   ```',
                                        children: [
                                            {
                                                type: 'codeBlock',
                                                source: '```\n>   a\n>   ```',
                                                content: 'a',
                                            },
                                        ],
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        type: 'paragraph',
                        source: 'b',
                        children: [
                            {
                                type: 'text',
                                source: 'b',
                                content: 'b',
                            },
                        ],
                    },
                ],
            },
        },
        'lazy line indented as a quote in a list item in a quote': {
            input: '> - a\n    > ',
            output: {
                type: 'quote',
                source: '> - a\n    > ',
                children: [
                    {
                        type: 'unorderedList',
                        source: '- a\n    > ',
                        items: [
                            {
                                type: 'listItem',
                                source: '- a\n    > ',
                                children: [
                                    {
                                        type: 'text',
                                        source: 'a\n    >',
                                        content: 'a\n>',
                                    },
                                ],
                            },
                        ],
                    },
                ],
            },
        },
        'lazy line indented as a rule in a list item in a quote': {
            input: '> 1) b\n    ---',
            output: {
                type: 'quote',
                source: '> 1) b\n    ---',
                children: [
                    {
                        type: 'orderedList',
                        source: '1) b\n    ---',
                        start: 1,
                        items: [
                            {
                                type: 'listItem',
                                source: '1) b\n    ---',
                                children: [
                                    {
                                        type: 'text',
                                        source: 'b\n    ---',
                                        content: 'b\n---',
                                    },
                                ],
                            },
                        ],
                    },
                ],
            },
        },
        'unclosed fence in a list item before blank lines': {
            input: '- ```\n\n\n',
            output: {
                type: 'unorderedList',
                source: '- ```\n\n',
                items: [
                    {
                        type: 'listItem',
                        source: '- ```\n\n',
                        children: [
                            {
                                type: 'codeBlock',
                                source: '```\n\n',
                                content: '\n',
                            },
                        ],
                    },
                ],
            },
        },
        'unclosed fence in a list item before blank lines and text': {
            input: '- ```\n\n\nb',
            output: {
                type: 'fragment',
                source: '- ```\n\n\nb',
                children: [
                    {
                        type: 'unorderedList',
                        source: '- ```\n\n',
                        items: [
                            {
                                type: 'listItem',
                                source: '- ```\n\n',
                                children: [
                                    {
                                        type: 'codeBlock',
                                        source: '```\n\n',
                                        content: '\n',
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        type: 'paragraph',
                        source: 'b',
                        children: [
                            {
                                type: 'text',
                                source: 'b',
                                content: 'b',
                            },
                        ],
                    },
                ],
            },
        },
        'unclosed fence in a quote in a list item before a blank line and an item': {
            input: '- > ~~~\n\n- b',
            output: {
                type: 'unorderedList',
                source: '- > ~~~\n\n- b',
                items: [
                    {
                        type: 'listItem',
                        source: '- > ~~~',
                        children: [
                            {
                                type: 'quote',
                                source: '> ~~~',
                                children: [
                                    {
                                        type: 'codeBlock',
                                        source: '~~~',
                                        content: '',
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        type: 'listItem',
                        source: '- b',
                        children: [
                            {
                                type: 'paragraph',
                                source: 'b',
                                children: [
                                    {
                                        type: 'text',
                                        source: 'b',
                                        content: 'b',
                                    },
                                ],
                            },
                        ],
                    },
                ],
            },
        },
        'quote after a tab in nested quotes': {
            input: '>>>> \t>',
            output: {
                type: 'quote',
                source: '>>>> \t>',
                children: [
                    {
                        type: 'quote',
                        source: '>>> \t>',
                        children: [
                            {
                                type: 'quote',
                                source: '>> \t>',
                                children: [
                                    {
                                        type: 'quote',
                                        source: '> \t>',
                                        children: [
                                            {
                                                type: 'quote',
                                                source: '\t>',
                                                children: [
                                                ],
                                            },
                                        ],
                                    },
                                ],
                            },
                        ],
                    },
                ],
            },
        },
        'quote indented by a tab and spaces in nested quotes': {
            input: '>>>\t  >',
            output: {
                type: 'quote',
                source: '>>>\t  >',
                children: [
                    {
                        type: 'quote',
                        source: '>>\t  >',
                        children: [
                            {
                                type: 'quote',
                                source: '>\t  >',
                                children: [
                                    {
                                        type: 'quote',
                                        source: '  >',
                                        children: [
                                        ],
                                    },
                                ],
                            },
                        ],
                    },
                ],
            },
        },
        'list item indented by spaces and a tab in a list item': {
            input: '-\t\n  \t-',
            output: {
                type: 'unorderedList',
                source: '-\t\n  \t-',
                items: [
                    {
                        type: 'listItem',
                        source: '-\t\n  \t-',
                        children: [
                            {
                                type: 'unorderedList',
                                source: '\t-',
                                items: [
                                    {
                                        type: 'listItem',
                                        source: '\t-',
                                        children: [
                                        ],
                                    },
                                ],
                            },
                        ],
                    },
                ],
            },
        },
        'quotes after a tab in a list item in a quote': {
            input: '>- >  \t>',
            output: {
                type: 'quote',
                source: '>- >  \t>',
                children: [
                    {
                        type: 'unorderedList',
                        source: '- >  \t>',
                        items: [
                            {
                                type: 'listItem',
                                source: '- >  \t>',
                                children: [
                                    {
                                        type: 'quote',
                                        source: '>  \t>',
                                        children: [
                                            {
                                                type: 'quote',
                                                source: ' \t>',
                                                children: [
                                                ],
                                            },
                                        ],
                                    },
                                ],
                            },
                        ],
                    },
                ],
            },
        },
        'a list item set far from its marker': {
            input: '-     Far',
            output: {
                type: 'unorderedList',
                source: '-     Far',
                items: [
                    {
                        type: 'listItem',
                        source: '-     Far',
                        children: [
                            {
                                type: 'codeBlock',
                                source: '    Far',
                                content: 'Far',
                            },
                        ],
                    },
                ],
            },
        },
        'list items indented with tabs': {
            input: '-\tOne\n\tcontinued\n- Two\n\t- Inner',
            output: {
                type: 'unorderedList',
                source: '-\tOne\n\tcontinued\n- Two\n\t- Inner',
                items: [
                    {
                        type: 'listItem',
                        source: '-\tOne\n\tcontinued',
                        children: [
                            {
                                type: 'text',
                                source: 'One\n\tcontinued',
                                content: 'One\ncontinued',
                            },
                        ],
                    },
                    {
                        type: 'listItem',
                        source: '- Two\n\t- Inner',
                        children: [
                            {
                                type: 'text',
                                source: 'Two',
                                content: 'Two',
                            },
                            {
                                type: 'unorderedList',
                                source: '- Inner',
                                items: [
                                    {
                                        type: 'listItem',
                                        source: '- Inner',
                                        children: [
                                            {
                                                type: 'text',
                                                source: 'Inner',
                                                content: 'Inner',
                                            },
                                        ],
                                    },
                                ],
                            },
                        ],
                    },
                ],
            },
        },
        'a list after a paragraph': {
            input: 'Intro\n- One\n- Two',
            output: {
                type: 'fragment',
                source: 'Intro\n- One\n- Two',
                children: [
                    {
                        type: 'paragraph',
                        source: 'Intro',
                        children: [
                            {
                                type: 'text',
                                source: 'Intro',
                                content: 'Intro',
                            },
                        ],
                    },
                    {
                        type: 'unorderedList',
                        source: '- One\n- Two',
                        items: [
                            {
                                type: 'listItem',
                                source: '- One',
                                children: [
                                    {
                                        type: 'text',
                                        source: 'One',
                                        content: 'One',
                                    },
                                ],
                            },
                            {
                                type: 'listItem',
                                source: '- Two',
                                children: [
                                    {
                                        type: 'text',
                                        source: 'Two',
                                        content: 'Two',
                                    },
                                ],
                            },
                        ],
                    },
                ],
            },
        },
        'a number in a paragraph as text': {
            input: 'The year was\n2026. Then came',
            output: {
                type: 'text',
                source: 'The year was\n2026. Then came',
                content: 'The year was\n2026. Then came',
            },
        },
        'an empty item in a paragraph as text': {
            input: 'Before\n*\nAfter',
            output: {
                type: 'text',
                source: 'Before\n*\nAfter',
                content: 'Before\n*\nAfter',
            },
        },
        'an ordered list from any number after a blank line': {
            input: 'Intro\n\n2. Two',
            output: {
                type: 'fragment',
                source: 'Intro\n\n2. Two',
                children: [
                    {
                        type: 'paragraph',
                        source: 'Intro',
                        children: [
                            {
                                type: 'text',
                                source: 'Intro',
                                content: 'Intro',
                            },
                        ],
                    },
                    {
                        type: 'orderedList',
                        source: '2. Two',
                        start: 2,
                        items: [
                            {
                                type: 'listItem',
                                source: '2. Two',
                                children: [
                                    {
                                        type: 'text',
                                        source: 'Two',
                                        content: 'Two',
                                    },
                                ],
                            },
                        ],
                    },
                ],
            },
        },
        'a list before a paragraph': {
            input: '- One\n- Two\n\nAfter',
            output: {
                type: 'fragment',
                source: '- One\n- Two\n\nAfter',
                children: [
                    {
                        type: 'unorderedList',
                        source: '- One\n- Two',
                        items: [
                            {
                                type: 'listItem',
                                source: '- One',
                                children: [
                                    {
                                        type: 'text',
                                        source: 'One',
                                        content: 'One',
                                    },
                                ],
                            },
                            {
                                type: 'listItem',
                                source: '- Two',
                                children: [
                                    {
                                        type: 'text',
                                        source: 'Two',
                                        content: 'Two',
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        type: 'paragraph',
                        source: 'After',
                        children: [
                            {
                                type: 'text',
                                source: 'After',
                                content: 'After',
                            },
                        ],
                    },
                ],
            },
        },
        'a code block': {
            input: '```js\nconst a = 1;\n\n**not bold**\n```',
            output: {
                type: 'codeBlock',
                source: '```js\nconst a = 1;\n\n**not bold**\n```',
                content: 'const a = 1;\n\n**not bold**',
                language: 'js',
            },
        },
        'a code block without a language': {
            input: '```\ncode\n```',
            output: {
                type: 'codeBlock',
                source: '```\ncode\n```',
                content: 'code',
            },
        },
        'a code block with tildes': {
            input: '~~~ ts extra\ncode\n~~~~',
            output: {
                type: 'codeBlock',
                source: '~~~ ts extra\ncode\n~~~~',
                content: 'code',
                language: 'ts',
            },
        },
        'a code block with an escaped language': {
            input: '```j\\s\ncode\n```',
            output: {
                type: 'codeBlock',
                source: '```j\\s\ncode\n```',
                content: 'code',
                language: 'j\\s',
            },
        },
        'an indented code block fence': {
            input: '  ```\n  indented\n    more\n  ```',
            output: {
                type: 'codeBlock',
                source: '  ```\n  indented\n    more\n  ```',
                content: 'indented\n  more',
            },
        },
        'a code block never closed': {
            input: '```js\ncode\nmore',
            output: {
                type: 'codeBlock',
                source: '```js\ncode\nmore',
                content: 'code\nmore',
                language: 'js',
            },
        },
        'a code block with a closing fence too indented': {
            input: '```\ncode\n    ```\n```',
            output: {
                type: 'codeBlock',
                source: '```\ncode\n    ```\n```',
                content: 'code\n    ```',
            },
        },
        'a quote ended by a line after its code': {
            input: '> ```\n> code\nAfter',
            output: {
                type: 'fragment',
                source: '> ```\n> code\nAfter',
                children: [
                    {
                        type: 'quote',
                        source: '> ```\n> code',
                        children: [
                            {
                                type: 'codeBlock',
                                source: '```\n> code',
                                content: 'code',
                            },
                        ],
                    },
                    {
                        type: 'paragraph',
                        source: 'After',
                        children: [
                            {
                                type: 'text',
                                source: 'After',
                                content: 'After',
                            },
                        ],
                    },
                ],
            },
        },
        'a quote ended by a line after its closed code block': {
            input: '> ```\n> code\n> ```\nAfter',
            output: {
                type: 'fragment',
                source: '> ```\n> code\n> ```\nAfter',
                children: [
                    {
                        type: 'quote',
                        source: '> ```\n> code\n> ```',
                        children: [
                            {
                                type: 'codeBlock',
                                source: '```\n> code\n> ```',
                                content: 'code',
                            },
                        ],
                    },
                    {
                        type: 'paragraph',
                        source: 'After',
                        children: [
                            {
                                type: 'text',
                                source: 'After',
                                content: 'After',
                            },
                        ],
                    },
                ],
            },
        },
        'a list item ended by a line after its code': {
            input: '- ~~~\n  code\nAfter',
            output: {
                type: 'fragment',
                source: '- ~~~\n  code\nAfter',
                children: [
                    {
                        type: 'unorderedList',
                        source: '- ~~~\n  code',
                        items: [
                            {
                                type: 'listItem',
                                source: '- ~~~\n  code',
                                children: [
                                    {
                                        type: 'codeBlock',
                                        source: '~~~\n  code',
                                        content: 'code',
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        type: 'paragraph',
                        source: 'After',
                        children: [
                            {
                                type: 'text',
                                source: 'After',
                                content: 'After',
                            },
                        ],
                    },
                ],
            },
        },
        'triple backticks within a line as inline code': {
            input: '```code``` here',
            output: {
                type: 'fragment',
                source: '```code``` here',
                children: [
                    {
                        type: 'code',
                        source: '```code```',
                        content: 'code',
                    },
                    {
                        type: 'text',
                        source: ' here',
                        content: ' here',
                    },
                ],
            },
        },
        rules: {
            input: 'Above\n\n---\n\n***\n\n___\n\n- - -\n\nBelow',
            output: {
                type: 'fragment',
                source: 'Above\n\n---\n\n***\n\n___\n\n- - -\n\nBelow',
                children: [
                    {
                        type: 'paragraph',
                        source: 'Above',
                        children: [
                            {
                                type: 'text',
                                source: 'Above',
                                content: 'Above',
                            },
                        ],
                    },
                    {
                        type: 'rule',
                        source: '---',
                    },
                    {
                        type: 'rule',
                        source: '***',
                    },
                    {
                        type: 'rule',
                        source: '___',
                    },
                    {
                        type: 'rule',
                        source: '- - -',
                    },
                    {
                        type: 'paragraph',
                        source: 'Below',
                        children: [
                            {
                                type: 'text',
                                source: 'Below',
                                content: 'Below',
                            },
                        ],
                    },
                ],
            },
        },
        'paragraphs between blocks without their indentation': {
            input: '# Title\n\n   Indented\n  lines  ',
            output: {
                type: 'fragment',
                source: '# Title\n\n   Indented\n  lines  ',
                children: [
                    {
                        type: 'heading',
                        source: '# Title',
                        level: 1,
                        children: {
                            type: 'text',
                            source: 'Title',
                            content: 'Title',
                        },
                    },
                    {
                        type: 'paragraph',
                        source: '   Indented\n  lines  ',
                        children: [
                            {
                                type: 'text',
                                source: 'Indented\n  lines',
                                content: 'Indented\nlines',
                            },
                        ],
                    },
                ],
            },
        },
        'blocks with different newlines': {
            input: '# Title\r\n- One\r- Two\n\nEnd',
            output: {
                type: 'fragment',
                source: '# Title\r\n- One\r- Two\n\nEnd',
                children: [
                    {
                        type: 'heading',
                        source: '# Title',
                        level: 1,
                        children: {
                            type: 'text',
                            source: 'Title',
                            content: 'Title',
                        },
                    },
                    {
                        type: 'unorderedList',
                        source: '- One\r- Two',
                        items: [
                            {
                                type: 'listItem',
                                source: '- One',
                                children: [
                                    {
                                        type: 'text',
                                        source: 'One',
                                        content: 'One',
                                    },
                                ],
                            },
                            {
                                type: 'listItem',
                                source: '- Two',
                                children: [
                                    {
                                        type: 'text',
                                        source: 'Two',
                                        content: 'Two',
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        type: 'paragraph',
                        source: 'End',
                        children: [
                            {
                                type: 'text',
                                source: 'End',
                                content: 'End',
                            },
                        ],
                    },
                ],
            },
        },
        'a document with every block': {
            input: 'Hi\n\n# Title\n\n- One\n\n> Quoted\n\n---\n\n```\ncode\n```\n\nBye',
            output: {
                type: 'fragment',
                source: 'Hi\n\n# Title\n\n- One\n\n> Quoted\n\n---\n\n```\ncode\n```\n\nBye',
                children: [
                    {
                        type: 'paragraph',
                        source: 'Hi',
                        children: [
                            {
                                type: 'text',
                                source: 'Hi',
                                content: 'Hi',
                            },
                        ],
                    },
                    {
                        type: 'heading',
                        source: '# Title',
                        level: 1,
                        children: {
                            type: 'text',
                            source: 'Title',
                            content: 'Title',
                        },
                    },
                    {
                        type: 'unorderedList',
                        source: '- One',
                        items: [
                            {
                                type: 'listItem',
                                source: '- One',
                                children: [
                                    {
                                        type: 'text',
                                        source: 'One',
                                        content: 'One',
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        type: 'quote',
                        source: '> Quoted',
                        children: [
                            {
                                type: 'paragraph',
                                source: 'Quoted',
                                children: [
                                    {
                                        type: 'text',
                                        source: 'Quoted',
                                        content: 'Quoted',
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        type: 'rule',
                        source: '---',
                    },
                    {
                        type: 'codeBlock',
                        source: '```\ncode\n```',
                        content: 'code',
                    },
                    {
                        type: 'paragraph',
                        source: 'Bye',
                        children: [
                            {
                                type: 'text',
                                source: 'Bye',
                                content: 'Bye',
                            },
                        ],
                    },
                ],
            },
        },
    }))('should parse %s', (_, {input, output}) => {
        expect(parse(input, {blocks: true})).toEqual(output);

        expectVerbatim(output, input);
    });

    it('should read nodes nested too deep as text', () => {
        const markdown = `${'!['.repeat(101)}a${'](u)'.repeat(101)}`;

        // Each image is described by the one it holds, but for the deepest, which is read as text
        expect(parse(markdown)).toEqual({
            type: 'image',
            source: markdown,
            src: 'u',
            alt: '![a](u)',
        });
    });

    it('should read emphases nested too deep as text', () => {
        const node = parse(`${'*'.repeat(202)}a${'*'.repeat(202)}`);

        expect(node.type).toBe('fragment');

        if (node.type !== 'fragment') {
            return;
        }

        const [before, emphasis, after] = node.children;

        let inner = emphasis;
        let depth = 0;

        while (inner.type === 'bold') {
            inner = inner.children;
            depth++;
        }

        expect(depth).toBe(100);

        expect(inner).toEqual({
            type: 'text',
            source: 'a',
            content: 'a',
        });

        expect(before).toEqual({
            type: 'text',
            source: '**',
            content: '**',
        });

        expect(after).toEqual({
            type: 'text',
            source: '**',
            content: '**',
        });
    });

    it('should read blocks nested too deep as paragraphs', () => {
        let node = parse(`${'>'.repeat(102)} a`, {blocks: true});
        let depth = 0;

        while (node.type === 'quote') {
            [node] = node.children;
            depth++;
        }

        expect(depth).toBe(101);

        expect(node).toEqual({
            type: 'paragraph',
            source: '> a',
            children: [
                {
                    type: 'text',
                    source: '> a',
                    content: '> a',
                },
            ],
        });
    });

    it('should parse only inline formatting and paragraphs by default', () => {
        expect(parse('# Title\n\n- **One**')).toEqual({
            type: 'fragment',
            source: '# Title\n\n- **One**',
            children: [
                {
                    type: 'paragraph',
                    source: '# Title',
                    children: [
                        {
                            type: 'text',
                            source: '# Title',
                            content: '# Title',
                        },
                    ],
                },
                {
                    type: 'paragraph',
                    source: '- **One**',
                    children: [
                        {
                            type: 'text',
                            source: '- ',
                            content: '- ',
                        },
                        {
                            type: 'bold',
                            source: '**One**',
                            children: {
                                type: 'text',
                                source: 'One',
                                content: 'One',
                            },
                        },
                    ],
                },
            ],
        });
    });

    it.each([
        [
            'Hello, \\*world\\*!',
            'Hello, *world*!',
        ],
        [
            '\\A\\B\\C',
            '\\A\\B\\C',
        ],
        [
            '\\\\\\',
            '\\\\',
        ],
        [
            'ABC\\',
            'ABC\\',
        ],
        [
            'ABC\\D',
            'ABC\\D',
        ],
        [
            'Not escaped',
            'Not escaped',
        ],
    ])('should unescape %s to %s', (input, output) => {
        expect(unescape(input)).toEqual(output);
    });
});
