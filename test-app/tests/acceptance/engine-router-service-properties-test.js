import { module, test } from 'qunit';
import { visit } from '@ember/test-helpers';
import { computed, defineProperty } from '@ember/object';
import { setupApplicationTest } from 'test-app/tests/helpers';
import { setupEngine } from 'ember-engines/test-support';

module('Acceptance | engine router service | properties', function (hooks) {
  setupApplicationTest(hooks);
  setupEngine(hooks, 'eager-blog');

  test('rootURL, currentURL and currentRouteName follow the host router', async function (assert) {
    const router = this.engine.lookup('service:router');

    await visit('/routable-engine-demo/eager-blog');

    assert.strictEqual(router.rootURL, '/');
    assert.strictEqual(router.currentURL, '/routable-engine-demo/eager-blog');
    assert.strictEqual(router.currentRouteName, 'index');

    await visit('/');

    assert.strictEqual(router.currentURL, '/');
  });

  test('a computed property can depend on them', async function (assert) {
    const consumer = { router: this.engine.lookup('service:router') };

    defineProperty(
      consumer,
      'summary',
      computed('router.{currentRouteName,currentURL}', function () {
        return `${this.router.currentRouteName} at ${this.router.currentURL}`;
      }),
    );

    await visit('/routable-engine-demo/eager-blog/post/1');

    assert.strictEqual(
      consumer.summary,
      'post at /routable-engine-demo/eager-blog/post/1',
    );

    await visit('/routable-engine-demo/eager-blog');

    assert.strictEqual(
      consumer.summary,
      'index at /routable-engine-demo/eager-blog',
    );
  });
});
