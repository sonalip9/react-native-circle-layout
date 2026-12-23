import { createTransitionTracker } from '../../utils/transitionTracker';

const setup = () => {
  const tracker = createTransitionTracker();
  const onEnd = jest.fn<void, [boolean]>();
  return { tracker, onEnd, unlisten: tracker.listen(onEnd) };
};

/**
 * One commit of the layout: every element restarts its animation, then the
 * layout reports the visibility it asked them for.
 * @param tracker The tracker under test.
 * @param visible The new visibility.
 * @param ids The elements that restart.
 */
const change = (
  tracker: ReturnType<typeof createTransitionTracker>,
  visible: boolean,
  ids: string[]
) => {
  ids.forEach((id) => tracker.start(id));
  tracker.request(visible);
  tracker.flush();
};

describe('createTransitionTracker', () => {
  it('reports the end once, after the last element ends', () => {
    const { tracker, onEnd } = setup();
    change(tracker, true, ['a', 'b']);

    tracker.end('a');
    expect(onEnd).not.toHaveBeenCalled();

    tracker.end('b');
    tracker.flush();
    expect(onEnd.mock.calls).toEqual([[true]]);
  });

  it('reports only the latest direction when a change is interrupted', () => {
    const { tracker, onEnd } = setup();
    change(tracker, true, ['a']);
    change(tracker, false, ['a']);

    tracker.end('a');

    expect(onEnd.mock.calls).toEqual([[false]]);
  });

  it('reports a change that every element finished before the request', () => {
    const { tracker, onEnd } = setup();
    tracker.start('a');
    tracker.end('a');
    tracker.request(true);
    tracker.flush();

    expect(onEnd.mock.calls).toEqual([[true]]);
  });

  it('does not report the hidden state a layout starts in', () => {
    const { tracker, onEnd } = setup();
    change(tracker, false, ['a']);
    tracker.end('a');

    expect(onEnd).not.toHaveBeenCalled();
  });

  it('does not report again when an element replays the same direction', () => {
    const { tracker, onEnd } = setup();
    change(tracker, true, ['a']);
    tracker.end('a');

    tracker.start('a');
    tracker.end('a');

    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it('stops waiting for an element that left', () => {
    const { tracker, onEnd } = setup();
    change(tracker, true, ['a', 'b']);
    tracker.end('a');

    tracker.leave('b');
    tracker.flush();

    expect(onEnd.mock.calls).toEqual([[true]]);
  });

  it('reports nothing while nobody listens, and keeps the change for later', () => {
    const { tracker, onEnd, unlisten } = setup();
    change(tracker, true, ['a']);
    unlisten();

    tracker.end('a');
    expect(onEnd).not.toHaveBeenCalled();

    tracker.listen(onEnd);
    tracker.flush();
    expect(onEnd.mock.calls).toEqual([[true]]);
  });
});
