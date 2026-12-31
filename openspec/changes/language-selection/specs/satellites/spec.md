## ADDED Requirements

### Requirement: Satellite purpose

The satellite card SHALL label its purpose in the selected language using recognized GCAT codes matched by NORAD number and international designator.

#### Scenario: Confirmed role

- **WHEN** a matching record contains MET or WEAPON
- **THEN** the Russian purpose field shows Метеосъёмка or Вооружение respectively

#### Scenario: No confirmed role

- **WHEN** the record is missing, its designator differs or the only code is WEAPON?
- **THEN** the purpose field indicates unavailable data and the orbital information remains visible
