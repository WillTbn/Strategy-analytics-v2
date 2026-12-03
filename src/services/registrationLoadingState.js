// Independent operations share one overlay without closing each other.
export function createRegistrationLoading(show, hide) {
  const pending = new Map();
  const render = () => {
    if (!pending.size) {
      hide();
      return;
    }
    const current = [...pending.values()]
      .sort((a, b) => a.priority - b.priority)
      .at(-1);
    show(current.message);
  };
  return (message, priority = 0) => {
    const token = Symbol();
    pending.set(token, { message, priority });
    render();
    let finished = false;
    return () => {
      if (finished) return;
      finished = true;
      pending.delete(token);
      render();
    };
  };
}
