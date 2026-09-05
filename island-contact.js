// Entry/exit hysteresis keeps a closed card from reopening under a stationary player.
export function createContactGate(margin = 0.8) {
  const inside = new Set();
  return {
    update(contacts, paused = false) {
      const current = new Set(contacts.map(c => c.id));
      for (const id of inside) if (!current.has(id)) inside.delete(id);
      const entered = [];
      for (const contact of contacts) {
        if (contact.distance > contact.radius + margin) inside.delete(contact.id);
        if (!paused && contact.distance <= contact.radius && !inside.has(contact.id)) {
          inside.add(contact.id);
          entered.push(contact.id);
        }
      }
      return entered;
    },
  };
}
