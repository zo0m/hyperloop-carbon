/**
 * Used by the generated bindings to keep the arguments of native method calls.
 */

/**
 * Checks whether the native side may depend on the JavaScript value after the call. Primitives, and
 * plain objects and arrays of them, are converted to independent native objects before the call.
 * Functions, native wrappers and everything unknown need their JavaScript object to stay alive.
 *
 * @param {*} value Argument passed to a native method
 * @return {boolean} True if the value has to be kept
 */
function needsKeeping(value) {
	var pending = [ value ];
	// guards against cyclic and shared references, created on demand as most arguments are primitives
	var visited;
	while (pending.length) {
		var current = pending.pop();
		if (current === null || (typeof current !== 'object' && typeof current !== 'function')) {
			continue;
		}
		if (visited && visited.has(current)) {
			continue;
		}
		if (!Array.isArray(current)) {
			var proto = Object.getPrototypeOf(current);
			if (proto !== Object.prototype && proto !== null) {
				return true;
			}
		}
		visited = visited || new Set();
		visited.add(current);
		var keys = Object.keys(current);
		for (var i = 0; i < keys.length; i++) {
			pending.push(current[keys[i]]);
		}
	}
	return false;
}

/**
 * Keeps the arguments of a method call for as long as the wrapper they were passed to lives.
 *
 * @param {Object} wrapper Generated class instance
 * @param {string} method Name of the called method
 * @param {Array} args Arguments of the call
 */
exports.keep = function keep(wrapper, method, args) {
	for (var i = 0; i < args.length; i++) {
		if (needsKeeping(args[i])) {
			wrapper.$private[method] = wrapper.$private[method] || [];
			wrapper.$private[method].push(args[i]);
		}
	}
};
