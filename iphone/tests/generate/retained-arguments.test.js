/**
 * Runs the generated code of an instance method and checks which arguments stay on the wrapper.
 * Needs the dependencies of iphone/hooks (npm ci).
 */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const util = require('../../hooks/generate/util');
const helper = require('../../Resources/hyperloop/hyperloop.arguments');

const id = { type: 'id', value: 'id', encoding: '@' };
const state = { class: { name: 'Service' }, imports: {} };

function makeService(argumentNames, dispatch) {
	const source = util.generateInstanceMethod(state, { classes: {}, blocks: {} }, {
		name: 'send',
		selector: 'send:',
		instance: true,
		arguments: argumentNames.map(name => Object.assign({ name }, id)),
		returns: { type: 'void', value: 'void', encoding: 'v' }
	});
	const Service = new Function('$arguments', '$dispatch', 'function Service() { this.$private = {}; }\n' + source + '\nreturn Service;');
	return new (Service(helper, dispatch || (() => {})))();
}

function Wrapper() {}

test('data arguments do not accumulate', () => {
	const service = makeService([ 'sql', 'parameters' ]);
	for (let i = 0; i < 1000; i++) {
		service.send('select ' + i, [ i, 'text', true, null, undefined, { nested: [ i ] }, Object.create(null) ]);
	}
	assert.ok(!service.$private.send);
});

test('functions, wrappers and other objects are kept in call order', () => {
	const kept = [ () => {}, new Wrapper(), new Date(), new Uint8Array(1), [ 1, { delegate: new Wrapper() } ], { callback() {} } ];
	const service = makeService([ 'label', 'value' ]);
	kept.forEach(value => service.send('label', value));
	assert.strictEqual(service.$private.send.length, kept.length);
	kept.forEach((value, i) => assert.strictEqual(service.$private.send[i], value));
});

test('arguments are kept before the native call', () => {
	const delegate = new Wrapper();
	let service;
	let seen;
	service = makeService([ 'delegate' ], () => {
		seen = service.$private.send.slice();
	});
	service.send(delegate);
	assert.strictEqual(seen.length, 1);
	assert.strictEqual(seen[0], delegate);
});

test('cyclic and shared data ends', () => {
	const cyclic = { items: [] };
	cyclic.items.push(cyclic, cyclic.items);
	let shared = [];
	for (let i = 0; i < 60; i++) {
		shared = [ shared, shared ];
	}
	const service = makeService([ 'first', 'second' ]);
	service.send(cyclic, shared);
	assert.ok(!service.$private.send);
	cyclic.items.push(new Wrapper());
	service.send(cyclic, shared);
	assert.strictEqual(service.$private.send.length, 1);
	assert.strictEqual(service.$private.send[0], cyclic);
});
