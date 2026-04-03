"""
UNO Game Logic — pure Python, no I/O.
Standard rules: 108-card deck, all action cards, win on empty hand.
Simplification: drawing a card always ends your turn.
Wild Draw Four is always playable (house rule).
"""
import random
from dataclasses import dataclass, field
from typing import Optional

COLORS = ['red', 'blue', 'green', 'yellow']
ACTION_TYPES = ['skip', 'reverse', 'draw_two']


@dataclass
class Card:
    color: str   # red / blue / green / yellow / wild
    type: str    # number / skip / reverse / draw_two / wild / wild_draw_four
    value: Optional[int] = None  # 0-9 for number cards

    def to_dict(self) -> dict:
        return {'color': self.color, 'type': self.type, 'value': self.value}

    def __repr__(self) -> str:
        if self.type == 'number':
            return f"{self.color[0].upper()}{self.value}"
        return f"{self.color[0].upper()}_{self.type}"


def create_deck() -> list:
    """Create and shuffle a standard 108-card UNO deck."""
    deck = []
    for color in COLORS:
        deck.append(Card(color, 'number', 0))           # one 0
        for n in range(1, 10):
            for _ in range(2):
                deck.append(Card(color, 'number', n))  # two of 1-9
        for _ in range(2):
            for action in ACTION_TYPES:
                deck.append(Card(color, action))        # two of each action
    for _ in range(4):
        deck.append(Card('wild', 'wild'))
        deck.append(Card('wild', 'wild_draw_four'))
    random.shuffle(deck)
    return deck


@dataclass
class Player:
    id: str
    name: str
    hand: list = field(default_factory=list)

    def to_dict(self, include_hand: bool = False) -> dict:
        d = {'id': self.id, 'name': self.name, 'card_count': len(self.hand)}
        if include_hand:
            d['hand'] = [c.to_dict() for c in self.hand]
        return d


class UnoGame:
    def __init__(self, game_id: str):
        self.game_id = game_id
        self.phase = 'lobby'   # lobby / playing / finished
        self.players: list = []
        self.deck: list = []
        self.discard: list = []
        self.current_idx: int = 0
        self.direction: int = 1        # 1 = clockwise, -1 = counter-clockwise
        self.current_color: Optional[str] = None
        self.winner_id: Optional[str] = None

    # ── Player management ───────────────────────────────────────────────────

    def add_player(self, pid: str, name: str) -> tuple:
        """Returns (success: bool, reason: str)."""
        if self.phase == 'playing':
            if any(p.id == pid for p in self.players):
                return True, 'rejoined'
            return False, 'game_in_progress'
        if self.phase == 'finished':
            return False, 'game_finished'
        if any(p.id == pid for p in self.players):
            return True, 'already_joined'
        if len(self.players) >= 10:
            return False, 'game_full'
        self.players.append(Player(pid, name))
        return True, 'joined'

    # ── Game flow ────────────────────────────────────────────────────────────

    def start(self) -> tuple:
        """Returns (success: bool, reason: str)."""
        if len(self.players) < 2:
            return False, 'need_more_players'
        if self.phase != 'lobby':
            return False, 'game_already_started'

        self.deck = create_deck()
        for p in self.players:
            p.hand = [self.deck.pop() for _ in range(7)]

        # First card must not be a wild
        while True:
            card = self.deck.pop()
            if card.color != 'wild':
                break
            self.deck.insert(0, card)

        self.discard = [card]
        self.current_color = card.color
        self.phase = 'playing'

        # Apply starting card effects
        if card.type == 'reverse':
            self.direction = -1
        elif card.type == 'skip':
            self._advance()
        elif card.type == 'draw_two':
            self._force_draw(self.players[self.current_idx], 2)
            self._advance()

        return True, 'started'

    # ── Turn mechanics ───────────────────────────────────────────────────────

    def _advance(self):
        n = len(self.players)
        self.current_idx = (self.current_idx + self.direction) % n

    def _reshuffle(self):
        if len(self.discard) <= 1:
            return
        top = self.discard.pop()
        self.deck = self.discard
        self.discard = [top]
        random.shuffle(self.deck)

    def _draw_one(self) -> Optional[Card]:
        if not self.deck:
            self._reshuffle()
        return self.deck.pop() if self.deck else None

    def _force_draw(self, player: Player, count: int):
        for _ in range(count):
            c = self._draw_one()
            if c:
                player.hand.append(c)

    # ── Game rules ───────────────────────────────────────────────────────────

    @property
    def current_player(self) -> Optional[Player]:
        if not self.players:
            return None
        return self.players[self.current_idx]

    def can_play(self, card: Card) -> bool:
        if card.color == 'wild':
            return True
        top = self.discard[-1] if self.discard else None
        if top is None:
            return True
        if card.color == self.current_color:
            return True
        if card.type == top.type:
            if card.type == 'number':
                return card.value == top.value
            return True
        return False

    def playable_indices(self, player: Player) -> list:
        return [i for i, c in enumerate(player.hand) if self.can_play(c)]

    # ── Actions ──────────────────────────────────────────────────────────────

    def play_card(self, pid: str, idx: int, chosen_color: Optional[str] = None) -> dict:
        if self.phase != 'playing':
            return {'ok': False, 'error': 'game_not_active'}
        cp = self.current_player
        if not cp or cp.id != pid:
            return {'ok': False, 'error': 'not_your_turn'}
        if idx < 0 or idx >= len(cp.hand):
            return {'ok': False, 'error': 'invalid_card'}
        card = cp.hand[idx]
        if not self.can_play(card):
            return {'ok': False, 'error': 'invalid_play'}

        cp.hand.pop(idx)
        self.discard.append(card)

        # Set active color
        if card.color == 'wild':
            self.current_color = chosen_color if chosen_color in COLORS else random.choice(COLORS)
        else:
            self.current_color = card.color

        # Check win condition
        if not cp.hand:
            self.phase = 'finished'
            self.winner_id = cp.id
            return {'ok': True, 'won': True, 'winner': cp.name}

        # Apply reverse before advancing
        if card.type == 'reverse':
            self.direction *= -1

        # Advance to next player
        self._advance()

        # Post-advance effects on the new current player
        next_p = self.current_player
        if card.type == 'skip':
            self._advance()                                  # skip next player
        elif card.type == 'draw_two':
            self._force_draw(next_p, 2)
            self._advance()                                  # next player also skips
        elif card.type == 'wild_draw_four':
            self._force_draw(next_p, 4)
            self._advance()                                  # next player also skips
        elif card.type == 'reverse' and len(self.players) == 2:
            self._advance()                                  # reverse == skip in 2-player

        return {'ok': True, 'won': False}

    def draw_card(self, pid: str) -> dict:
        if self.phase != 'playing':
            return {'ok': False, 'error': 'game_not_active'}
        cp = self.current_player
        if not cp or cp.id != pid:
            return {'ok': False, 'error': 'not_your_turn'}

        card = self._draw_one()
        if not card:
            return {'ok': False, 'error': 'no_cards'}

        cp.hand.append(card)
        self._advance()
        return {'ok': True}

    # ── State ────────────────────────────────────────────────────────────────

    def state_for(self, pid: Optional[str] = None) -> dict:
        top = self.discard[-1] if self.discard else None
        state = {
            'game_id': self.game_id,
            'phase': self.phase,
            'players': [p.to_dict() for p in self.players],
            'top_card': top.to_dict() if top else None,
            'current_color': self.current_color,
            'direction': self.direction,
            'current_player_id': self.current_player.id if self.current_player else None,
            'winner_id': self.winner_id,
            'deck_size': len(self.deck),
        }
        if pid:
            player = next((p for p in self.players if p.id == pid), None)
            if player:
                state['my_hand'] = [c.to_dict() for c in player.hand]
                is_turn = bool(
                    self.current_player
                    and self.current_player.id == pid
                    and self.phase == 'playing'
                )
                state['is_my_turn'] = is_turn
                state['playable_indices'] = self.playable_indices(player) if is_turn else []
        return state
