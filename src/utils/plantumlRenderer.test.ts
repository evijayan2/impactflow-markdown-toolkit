import test from 'node:test';
import assert from 'node:assert/strict';
import { renderPlantUmlToSvg } from './plantumlRenderer';

test('renderPlantUmlToSvg renders sequence diagram SVG with participants and messages', () => {
  const result = renderPlantUmlToSvg(`@startuml
title Auth Flow
actor User
participant "Auth API" as API
User -> API : POST /login
API --> User : 200 OK
@enduml`);

  assert.equal(result.diagramType, 'sequence');
  assert.ok(result.svg.startsWith('<svg'));
  assert.ok(result.svg.includes('Auth Flow'));
  assert.ok(result.svg.includes('Auth API'));
  assert.ok(result.svg.includes('POST /login'));
});

test('renderPlantUmlToSvg renders component diagram SVG', () => {
  const result = renderPlantUmlToSvg(`@startuml
[Markdown Buffer] --> [Renderer] : parse
[Renderer] --> [Preview Pane] : svg
@enduml`);

  assert.equal(result.diagramType, 'component');
  assert.ok(result.svg.includes('Markdown Buffer'));
  assert.ok(result.svg.includes('Preview Pane'));
});

test('renderPlantUmlToSvg renders class diagram SVG', () => {
  const result = renderPlantUmlToSvg(`@startuml
class EditorProvider {
  +viewType: string
  +resolveCustomTextEditor()
}
class ThemeEngine {
  +applyTheme()
}
EditorProvider --> ThemeEngine : uses
@enduml`);

  assert.equal(result.diagramType, 'class');
  assert.ok(result.svg.includes('EditorProvider'));
  assert.ok(result.svg.includes('ThemeEngine'));
});

test('renderPlantUmlToSvg throws on empty input', () => {
  assert.throws(() => renderPlantUmlToSvg('   '), /empty/i);
});
