## Windows

- The normal files need **Windows 10 or newer**. They are built with Electron 33.
- The Windows 7 files run on **Windows 7, 8 and 8.1**. They are built with Electron 22, the last version that supports those systems.

## Good To Know

- **CM Start Year** and **CM Patch Manager** work with the original `cm0102.exe`, version 3.9.68. The launcher of Bosman Edition starts only an untouched exe, so do not use a patched one there.
- **CM Real Players Editor** needs Bosman Edition 0.8.0 or newer. The game reads `real_players.tsv` only together with `real_player_clubs.tsv` and `real_player_nations.tsv` from the same folder.
- **CM Tactic Ranks** is for both CM 01/02 and Bosman Edition. Its results were measured with the original 3.68 match engine, so in another version the order of the tactics can be different.
- **CM Save Editor** can hold back or fix values that the game does not accept, but keep a copy of a save before you change it.
- **Swap Nation** of CM Database Builder has 21 nations that can give their place. The calendar, the number of clubs and the rules stay those of the old league.

## Databases Made With Older Versions

- A database changed with CM Database Tool before 6.7 or with CM Database Builder before 2.7 can give foreign names to new players of a nation. Run Check Database, or Validate Database, once and apply the fix.
- A database adapted with CM Database Tool before 6.5 needs Adapt To CM0102 again.
- A Saturn database from v4 to v9 adapted with CM Database Tool before 7.7 can stop the game at Initialising Game Data. Run Adapt To CM0102 again from the original Saturn files.
- If you deleted a city, stadium or club with CM Database Builder 2.9 or older, go back to the backup from before the deletion. Some links behind the deleted row moved to the wrong record.
- A database whose nations or leagues were swapped with CM Database Builder before 3.3, and that had rivals of national teams, keeps wrong rivals. Make it again from the original database.
- An exe changed with CM Start Year before 2.8 for a start before 2001 needs one Apply of the same year.
- An exe that starts in 2005, 2009, 2013, 2017, 2021 or 2025 and was made with CM Start Year before 3.1 has a wrong first World Cup. Run Check And Fix of CM Start Year, then start a new game.
- If the game shows a player as "Name, ?", run Check Database of CM Database Tool or Check And Fix of CM Database Builder, then start a new game.
- An exe of CM Database Builder before 4.7 keeps the leagues and cups of its version. For the new ones make a new game exe and start a new game.
