## Описание

браузерное приложение для игры в шахматы вдвоём на одном устройстве. Проект сделан на HTML, CSS и JavaScript.

## Запуск

1. Распакуйте архив.
2. Откройте `index.html` в браузере.
3. Установка дополнительных программ и пакетов не требуется.

Шрифт загружается из Google Fonts. Если интернет недоступен, браузер использует системный шрифт.

## UML-диаграмма

```mermaid
classDiagram
    class GameState {
      board
      turn
      selected
      castle
      history
      lastMove
    }
    class Rules {
      possibleMoves()
      legalMoves()
      attacked()
      inCheck()
      hasAnyMove()
    }
    class GameActions {
      startGame()
      playMove()
      undoMove()
      flipBoard()
    }
    class Interface {
      drawBoard()
      updateStatus()
      drawHistory()
      drawCoordinates()
    }
    GameActions --> GameState : меняет состояние
    GameActions --> Rules : проверяет ходы
    Rules --> GameState : читает позицию
    Interface --> GameState : отображает данные
    GameActions --> Interface : обновляет экран
```

## UML-диаграмма последовательности хода

```mermaid
sequenceDiagram
    actor Игрок
    participant UI as Интерфейс
    participant Game as Игровая логика
    participant Rules as Проверка правил
    Игрок->>UI: Выбирает фигуру
    UI->>Game: clickCell()
    Game->>Rules: legalMoves()
    Rules-->>Game: Список допустимых ходов
    Game-->>UI: Подсветка клеток
    Игрок->>UI: Выбирает клетку
    UI->>Game: playMove()
    Game->>Rules: Проверка шаха и мата
    Rules-->>Game: Результат проверки
    Game-->>UI: Обновление доски и статуса
```
