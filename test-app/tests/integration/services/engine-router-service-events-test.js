import { module, test } from 'qunit';
import { setupTest } from 'test-app/tests/helpers';
import { setupEngine } from 'ember-engines/test-support';
import { run } from '@ember/runloop';

module(
  'Integration | Service | engine router service | events',
  function (hooks) {
    setupTest(hooks);
    setupEngine(hooks, 'eager-blog');

    test('it passes on the host router events with their arguments', function (assert) {
      const hostRouter = this.owner.lookup('service:router');
      const router = this.engine.lookup('service:router');
      const transition = {};

      for (const name of ['routeWillChange', 'routeDidChange']) {
        router.on(name, (...args) => {
          assert.step(name);
          assert.strictEqual(args.length, 1);
          assert.strictEqual(args[0], transition);
        });
        hostRouter.trigger(name, transition);
      }

      assert.verifySteps(['routeWillChange', 'routeDidChange']);
    });

    test('it stops listening to the host router when the engine is destroyed', function (assert) {
      const hostRouter = this.owner.lookup('service:router');
      const router = this.engine.lookup('service:router');

      router.on('routeDidChange', () => assert.step('routeDidChange'));
      run(() => this.engine.destroy());
      hostRouter.trigger('routeDidChange', {});

      assert.verifySteps([]);
    });

    test('listeners run newest first, and `off` removes only the given one', function (assert) {
      const router = this.engine.lookup('service:router');
      const first = () => assert.step('first');
      const second = () => assert.step('second');

      assert.strictEqual(router.on('routeDidChange', first), router);
      router.on('routeDidChange', second);
      router.trigger('routeDidChange');

      assert.verifySteps(['second', 'first']);

      assert.strictEqual(router.off('routeDidChange', second), router);
      router.trigger('routeDidChange');

      assert.verifySteps(['first']);
    });

    test('adding the same listener twice runs it once', function (assert) {
      const router = this.engine.lookup('service:router');
      const listener = () => assert.step('listener');

      router.on('routeDidChange', listener);
      router.on('routeDidChange', listener);
      router.trigger('routeDidChange');

      assert.verifySteps(['listener']);
    });

    test('adding a listener again with `one` keeps its place and runs it once more', function (assert) {
      const router = this.engine.lookup('service:router');
      const first = () => assert.step('first');
      const second = () => assert.step('second');

      router.on('routeDidChange', first);
      router.on('routeDidChange', second);
      router.one('routeDidChange', first);
      router.trigger('routeDidChange');
      router.trigger('routeDidChange');

      assert.verifySteps(['second', 'first', 'second']);
    });

    test('`one` runs the listener a single time', function (assert) {
      const router = this.engine.lookup('service:router');

      assert.strictEqual(
        router.one('routeDidChange', () => {
          assert.step('listener');
          router.trigger('routeDidChange');
        }),
        router,
      );
      router.trigger('routeDidChange');
      router.trigger('routeDidChange');

      assert.verifySteps(['listener']);
    });

    test('a listener can have a target, and be the name of a method on it', function (assert) {
      const router = this.engine.lookup('service:router');
      const target = {
        onChange(value) {
          assert.step(`by name: ${value}`);
          assert.strictEqual(this, target);
        },
      };
      const other = {};
      function listener(value) {
        assert.step(`by function: ${value}`);
        assert.strictEqual(this, target);
      }

      router.on('routeDidChange', target, 'onChange');
      router.on('routeDidChange', target, listener);
      router.trigger('routeDidChange', 'a');

      assert.verifySteps(['by function: a', 'by name: a']);

      router.on('routeDidChange', other, listener);
      router.off('routeDidChange', other, listener);
      router.off('routeDidChange', target, 'onChange');
      router.trigger('routeDidChange', 'b');

      assert.verifySteps(['by function: b']);
    });

    test('a listener without a target runs on the service', function (assert) {
      const router = this.engine.lookup('service:router');
      let context;

      router.on('routeDidChange', function () {
        context = this;
      });
      router.trigger('routeDidChange');

      assert.strictEqual(context, router);
    });

    test('a listener removed by another one still gets the current event', function (assert) {
      const router = this.engine.lookup('service:router');
      const removed = () => assert.step('removed');

      router.on('routeDidChange', removed);
      router.one('routeDidChange', () => {
        assert.step('remover');
        router.off('routeDidChange', removed);
      });
      router.trigger('routeDidChange');
      router.trigger('routeDidChange');

      assert.verifySteps(['remover', 'removed']);
    });

    test('a missing listener is skipped', function (assert) {
      const router = this.engine.lookup('service:router');

      router.on('routeDidChange', () => assert.step('listener'));
      router.on('routeDidChange', undefined);
      router.trigger('routeDidChange');

      assert.verifySteps(['listener']);
    });

    test('`has` tells whether an event has listeners', function (assert) {
      const router = this.engine.lookup('service:router');
      const listener = () => {};

      assert.false(router.has('routeDidChange'));

      router.on('routeDidChange', listener);

      assert.true(router.has('routeDidChange'));
      assert.false(router.has('routeWillChange'));

      router.off('routeDidChange', listener);

      assert.false(router.has('routeDidChange'));
    });
  },
);
