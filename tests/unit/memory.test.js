describe('memory data model functions', () => {
  let data;

  // Re-load module for a clean in-memory DB each test file run
  beforeEach(() => {
    jest.resetModules();
    data = require('../../src/model/data/memory');
  });

  test('writeFragment() and readFragment() work', async () => {
    const fragment = {
      id: 'id1',
      ownerId: 'owner1',
      created: new Date().toISOString(),
      updated: new Date().toISOString(),
      type: 'text/plain',
      size: 0,
    };

    await data.writeFragment(fragment);
    const result = await data.readFragment('owner1', 'id1');

    expect(result).toEqual(fragment);
  });

  test('writeFragmentData() and readFragmentData() work with Buffers', async () => {
    const buf = Buffer.from('hello');
    await data.writeFragmentData('owner1', 'id1', buf);

    const result = await data.readFragmentData('owner1', 'id1');
    expect(Buffer.isBuffer(result)).toBe(true);
    expect(result.toString()).toBe('hello');
  });

  test('listFragments() returns ids by default', async () => {
    const f1 = {
      id: 'a',
      ownerId: 'owner1',
      created: new Date().toISOString(),
      updated: new Date().toISOString(),
      type: 'text/plain',
      size: 0,
    };
    const f2 = { ...f1, id: 'b' };

    await data.writeFragment(f1);
    await data.writeFragment(f2);

    const ids = await data.listFragments('owner1');
    expect(ids.sort()).toEqual(['a', 'b']);
  });

  test('listFragments(ownerId, true) returns full fragments as JSON strings', async () => {
  const f1 = {
    id: 'a',
    ownerId: 'owner1',
    created: new Date().toISOString(),
    updated: new Date().toISOString(),
    type: 'text/plain',
    size: 0,
  };

  await data.writeFragment(f1);

  const full = await data.listFragments('owner1', true);

  expect(Array.isArray(full)).toBe(true);
  expect(full.length).toBe(1);

  // The provided memory layer returns JSON strings
  expect(full[0]).toBe(JSON.stringify(f1));

  // Optional: if you want to verify the object content too
  expect(JSON.parse(full[0])).toEqual(f1);
});

  test('deleteFragment() removes fragment metadata and data', async () => {
    const fragment = {
      id: 'id1',
      ownerId: 'owner1',
      created: new Date().toISOString(),
      updated: new Date().toISOString(),
      type: 'text/plain',
      size: 0,
    };

    await data.writeFragment(fragment);
    await data.writeFragmentData('owner1', 'id1', Buffer.from('hello'));

    await data.deleteFragment('owner1', 'id1');

    const meta = await data.readFragment('owner1', 'id1');
    const raw = await data.readFragmentData('owner1', 'id1');

    expect(meta).toBeUndefined();
    expect(raw).toBeUndefined();
  });
});
