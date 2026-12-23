# SimDrive prototype (BLG 551E, Project 3, Garage Drivers)

This is the final SimDrive prototype after the redesign in Project 3. It is one web page.
It shows the windshield, the car controls, the centre touchscreen and the driver's phone side
by side. The keyboard stands in for the real car controls.

## How to run it

You only need a browser (we used Chrome; Edge and Firefox also work).

1. Open `index.html` by double-clicking it. Nothing needs to be installed and it works offline.
2. Make the window full screen (F11 on Windows, Ctrl+Cmd+F on a Mac). The page scales to fit.

If your browser blocks local files for some reason, start a small web server in this folder
and open the address it prints:

```
python -m http.server 8000
```

Then go to http://localhost:8000

## Controls

| Car control        | Key           | Mouse                               |
|--------------------|---------------|-------------------------------------|
| Steering wheel     | Left, Right   | drag the wheel                      |
| Brake pedal        | Space or Down | click and hold Brake                |
| Gas pedal          | Up            | click and hold Gas                  |
| Left indicator     | Q             | click the stalk                     |
| Right indicator    | E             | click the stalk                     |
| Hazard button      | H             | click it                            |
| Look in mirror     | M             | click it                            |
| Handbrake / gear (G also picks R when parking) | B / G         | click them                          |
| Centre touchscreen | -             | click (EXIT SIM: press and hold 1.5 s) |
| Phone              | -             | click                               |

On the windshield menus: turn the wheel to aim, tap the brake to choose, left indicator to go
back, hold the brake for 1.5 seconds to leave simulation mode. While driving: hazard button to
pause, then choose **Exit sim** or hold the brake; or hold the red EXIT SIM button.

## What changed since Project 2

Fixes for the problems found in the Project 2 usability test:

* **Leaving during a drive (issue 1).** Hold the brake while standing still in a drive and a
  card explains how to leave; the hazard button and EXIT SIM glow. The pause menu has a new
  **Exit sim** option. Leaving is shorter: 1.5 s hold, real mode 0.5 s later (was 2 s and 1 s).
* **Conditions screen (issue 2).** The right indicator now confirms the option under the needle,
  like the brake.
* **Replays and the phone (issue 3).** Last drive on the phone says where replays play, and each
  mistake has **Watch in car**, which opens that replay on the windshield (or right after you
  turn on simulation mode).
* **Inviting the instructor (issue 4).** The lesson screen starts with the phone step. Pressing
  the brake there before anyone is invited opens the invite screen on the phone.
* **Speeding (issue 5).** Between 51 and 53 km/h a soft "Ease off a little" cue appears. It is
  not counted as a mistake.

New functions for the demonstration:

* **Practice this spot** (in a replay): a short drive that rebuilds the situation of the mistake
  and tells you if you got it right this time.
* **Comfort settings** (pause menu and phone settings): smaller view and softer picture.
* **Instructor's phone**: Draw (the drawing appears on the windshield), Talk (quick phrases, read
  out loud), Restart from this spot (back 8 seconds). Pause and Hazard work as before.
* **Delete all saved drives** in the phone settings now really deletes them.

Added for the final presentation (after the usability test, so not tested with users yet):

* **Practice a move**: parallel parking and roundabout (seen from above), hill start, highway
  merge. A card shows the steps and a result card says what went wrong.
* **Race**: 1.5 km against Can, Elif or both. The computer drives your friends' cars.
* **Add a route** on the phone: name it, tap the map, mark hard spots. It then appears in
  **My routes** in the car. Added routes stay until the page is reloaded.
* **Car pulls out**: the third hazard on the instructor's phone.
* **Progress** shows example weeks plus the drives and moves you do in this session.
* **Phones**: open the page on a phone and turn it sideways. The controls are on the screen.

Not included: real two-way voice, and lessons between two real devices. The instructor's phone
is the second tab on the same screen.

## Demo tips

* Click the **Instructor's phone** tab above the phone to play the instructor during a lesson.
* In a lesson the hazard also comes by itself after about 12 seconds of driving.

## Test panel (only for the test team)

Press the backtick key (`` ` ``, left of 1) to open or close it. It works as in Project 2:
pick a task, press **Start timer**, the task ends by itself, then type the participant's
estimate and press **Save row**. Results can be downloaded as CSV files.

## Screenshots

`index.html?shot=s2` (and other names, for example coach, s6v3, s4v3, lessonv3, lessonnudge,
p5v3, p5sent, spot, spotok, comfort, draw, talk) opens the page frozen in one state. We used this
for the screenshots in the report.

## Files

* `index.html` - the page
* `style.css` - layout and look
* `modes.js` - practise a move, race and add a route
* `app.js` - everything else: screens, road drawing, driving, mistakes, phone, test panel
