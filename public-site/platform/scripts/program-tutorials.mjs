// Match the assigned launch address locally. No reading other tabs or third-party requests.
// Each step has a short control label followed by one thing to try.
const guides = {
  pixilart:["Pixilart",
    ["Pencil","Choose Pencil. Pick a color and click one square on the canvas. That little square is one pixel."],
    ["Draw an outline","Drag with Pencil to draw a small box. Connect the corners so there are no gaps."],
    ["Bucket","Pick a different color. Select Bucket and click inside your box. If color spills outside, undo the fill and close the gap."],
    ["Eraser","Choose Eraser. Click one square inside the box to remove its color. Try drawing that pixel again."],
    ["Color picker","Select Color picker. Click the outline to pick up its color. Switch back to Pencil and add a detail."],
    ["Stamp","Want to add a shape? Select Stamp, choose a stamp and click where you want it. Skip this if your teacher wants only hand-drawn pixels."],
    ["Show your work","Check your drawing against Directions. Save your project as your teacher showed you. For a picture of your work, choose Evidence and select the Pixilart tab."]],
  builder:["STEM Builder",
    ["Start building","Choose Start Building. Pick the mission in your directions, or try Guided bridge for practice."],
    ["Place a piece","Choose a building material and select a spot on the grid. Add a second piece beside the first."],
    ["Check the shape","Look at your build from another side. Check that the pieces touch where you want support."],
    ["Try one change","Test the design against your mission. Change one piece, test again and capture the version you want to explain."]],
  dance:["BOB’s Dance Lab",
    ["Choose a routine","Open the song or routine your teacher picked. For a video project, use only a clip you have permission to use."],
    ["Watch a short part","Play a few seconds. Pause after the first move. Notice what the hands and feet do."],
    ["Practice","Replay that part slowly if you can. Practice one move, then connect it to the next move."],
    ["Check your timing","Play the section again. Notice one beat you matched and one move to improve."]],
  zap:["Zap the Back",
    ["Open an image","Choose a picture your teacher approved. Decide which object should stay."],
    ["Remove the background","Use the background removal tool. Check the spaces around the edges of the object."],
    ["Fix the edges","Look closely at small details. If a part disappeared, undo or go back to your original and try again."],
    ["Compare","Compare your original with the result. Save the new picture separately so you keep both versions."]],
  studio:["Challenge Creator Studio",
    ["Choose a studio","Open Level-Up Studio for a level challenge or Full Studio for your own design. Follow the mode your teacher assigned."],
    ["Build a path","Place a start and a goal. Leave a path the player can use. Add one challenge along the way."],
    ["Play test","Start a play test. Try to reach the goal without changing your design."],
    ["Improve","Return to editing. Fix one tricky spot and play again. Save your level with a name you will recognize."]],
  scratch:["Scratch",
    ["Start a project","Open your assigned project or choose Create. Select the sprite you want to move."],
    ["Events","Open Events. Drag the block with the green flag into the coding area."],
    ["Motion","Open Motion. Snap a move 10 steps block under the flag block."],
    ["Run it","Click the green flag. Change 10 to 30 and click the flag again. What changed?"]],
  slides:["Google Slides",["Choose a slide","Select a slide on the left. If you are reading a directions deck, use the arrow keys to move through it."],["Add words","In an editable slide, click a text box to type. To make another one, choose Insert, then Text box and drag on the slide."],["Move a picture","Select a picture. Drag the middle to move it or a corner to resize it."],["Check","Look at the whole slide. Can you read the words and see the pictures without anything covering them?"]],
  docs:["Google Docs",["Place the cursor","Click where you want words to appear. Look for the blinking line."],["Write","Type one sentence. Press Enter to start a new paragraph."],["Revise","Drag across words to select them. Use the toolbar to make a heading bold, then reread your page."]],
  sheets:["Google Sheets",["Choose a cell","Click an empty cell in the assigned area. Its address uses a column letter and a row number."],["Enter data","Type a heading and press Enter. Put one value in each cell below it."],["Check","Look down the column. Correct a value by clicking its cell and typing the new number."]],
  drive:["Google Drive",["Find your file","Use the file name from Directions. Open the file or folder your teacher shared."],["Read a page","For a directions file, scroll or use the page controls to find your assigned page. Zoom in to read small words."],["Go back","Keep your directions open while you work. Switch back to the activity tab when ready."]],
  tinkercad:["Tinkercad",["Choose a shape","Open your assigned 3D design. Drag a box from Basic Shapes onto the workplane."],["Resize","Click the box. Drag a corner handle to change its base. Use the top handle to change its height."],["Look around","Try the view cube to look from the top and side. Check that the box touches the workplane."],["Combine","Add another shape. Select both and use Group if you want them to act like one piece."]],
  canva:["Canva",["Start a design","Open the design your teacher shared or choose the size in Directions."],["Elements","Select Elements. Choose a simple shape, then drag it into place. Use a corner to resize it."],["Text","Select Text and add a heading. Type your own words. Pick a color that stands out."],["Check","Look at the whole page. Make sure your words and pictures fit. Follow your teacher’s saving directions."]],
  piskel:["Piskel",["Draw","Create a sprite. Pick a color and use the pen on the grid."],["Make a frame","Duplicate the first frame. Change a few pixels in the copy."],["Preview","Watch the animation preview. Adjust the speed until you can see the movement."]],
  autodraw:["AutoDraw",["Sketch","Select AutoDraw and sketch a simple object."],["Choose","Look at the suggestions across the top. Select one that matches your idea."],["Color","Pick a color and use Fill inside a closed shape."]],
  colors:["Coolors",["Choose a palette","Open the palette generator. Press the space bar to try a set of colors."],["Lock a color","Use the lock on a color you like. Press space again to change the unlocked colors."],["Use the colors","Copy the color codes you need so you can use the same colors in your design."]],
  blocks:["Toy Theater Build",["Pick a piece","Choose a block and drag it into the building area."],["Line up pieces","Add a second block beside it. Build a row before adding height."],["Check your model","Look for gaps or overlaps. Move one piece to improve the design."]],
  tangram:["Toy Theater Tangram",["Explore","Choose a puzzle. Find a corner that might fit a large triangle."],["Move and turn","Drag the triangle into place. Turn it until the edges match."],["Finish","Fit the smaller pieces into the spaces. Check for gaps and overlaps."]],
  lightbot:["Lightbot",["Plan","Find a blue tile. Decide which way the robot is facing."],["Add commands","Put move and turn commands in order. Add the light command when the robot reaches the tile."],["Test","Run your program. Fix the first command that sends the robot the wrong way."]],
  code:["Code.org",["Open a puzzle","Open the assigned lesson. Read the goal above the puzzle."],["Build the code","Drag a block to the workspace. Snap it below the starting block."],["Run","Choose Run. Compare what happened with the goal. Reset and change one block."]],
  alchemy:["Little Alchemy 2",["Pick an element","Drag one element into the workspace."],["Combine","Drag a second element onto the first. Watch for a new item."],["Experiment","Try your new item with another element. Record a combination that worked."]],
  quick:["Quick, Draw!",["Read the word","Look at the object you are asked to draw."],["Sketch","Start with its biggest shape. Add the detail that makes the object easy to recognize."],["Compare","Check the guesses. Which detail helped the computer recognize it?"]],
  interland:["Interland",["Choose an island","Select the island your teacher named. Read the goal and look at the control hints."],["Practice","Try one move using the keys shown. Read each situation before choosing an answer."],["Check feedback","Read what happened. Use that clue to decide what to try next."]],
  rabbit:["Coding for Carrots",["Find the carrots","Count the spaces between the rabbit and the next carrot."],["Add blocks","Place move and turn blocks in the order the rabbit should follow."],["Play","Run your code. Watch the first wrong move and change that block."]],
  machine:["Teachable Machine",["Make groups","Open your assigned project. Give each class a name that describes its objects."],["Add examples","Use approved object images in the correct groups. Try several angles for each object."],["Train and test","Train the model. Try a new object image and compare the prediction with the right group."]],
  mech:["Mecabricks",["Open the workshop","Find your first brick in the parts list. Add it to the building area."],["Move the piece","Select the brick and use the arrows to position it. Add a second brick."],["Check from the side","Turn the view and check that the pieces connect."]],
  photo:["Pixlr",["Open","Open a teacher-approved image in the editor."],["Crop","Choose Crop and drag the edges to frame the part you want. Apply the change."],["Adjust","Try one adjustment. Undo it if needed. Save a copy so you still have the original."]],
  luna:["LunaPic",["Open","Choose a teacher-approved picture. For coloring, start with an outline."],["Fill","Use Paint Bucket from the Draw tools. Choose a color and click inside a closed area."],["Check edges","If color spreads, undo it and check the outline. Choose another area and repeat."]],
  nova:["NOVA Labs",["Open the lab","Choose the assigned investigation and read its question."],["Try a round","Follow the first example. Change one choice and watch the result."],["Collect evidence","Compare your two results. Record a detail that helps answer the lab question."]],
  demo:["AI Experiments",["Choose an experiment","Find the experiment named in Directions. Read what it uses as input."],["Test","Try a teacher-approved example without personal information."],["Compare","Change one detail and compare the two results."]],
  puzzle:["Coolmath Games",["Find the puzzle","Open only the assigned game. Find its instructions or controls."],["Try a move","Make one move and check what changes on the board."],["Plan","Predict your next move. Test it and compare the result."]]
};
const hosts = new Map(Object.entries({
  "builder.thinkamigbob.com":"builder", "dance.thinkamigbob.com":"dance",
  "zap.thinkamigbob.com":"zap","thinkamigbob-classroom-test.pages.dev":"studio",
  "pixilart.com":"pixilart","scratch.mit.edu":"scratch","tinkercad.com":"tinkercad",
  "slides.google.com":"slides","sheets.google.com":"sheets","drive.google.com":"drive",
  "canva.com":"canva","piskelapp.com":"piskel","autodraw.com":"autodraw","coolors.co":"colors",
  "lightbot.com":"lightbot","code.org":"code","studio.code.org":"code","littlealchemy2.com":"alchemy",
  "quickdraw.withgoogle.com":"quick","beinternetawesome.withgoogle.com":"interland",
  "teachablemachine.withgoogle.com":"machine","mecabricks.com":"mech","pixlr.com":"photo",
  "lunapic.com":"luna","coolmathgames.com":"puzzle"
}));
export function programTutorial(active){
  let site="",path="";
  try{
    const link=new URL(active.url);
    if(/^https?:$/.test(link.protocol)){site=link.hostname.replace(/^www\./,"");path=link.pathname;}
  }catch{}
  let key=hosts.get(site);
  if(site==="docs.google.com")key=new Map([["presentation","slides"],["document","docs"],["spreadsheets","sheets"]]).get(path.split("/")[1]);
  if(site==="toytheater.com")key=new Map([["build","blocks"],["tangram","tangram"]]).get(path.split("/")[1]);
  if(site==="pbs.org"&&path.startsWith("/wgbh/nova/labs/"))key="nova";
  if(site==="doodles.google"&&path.includes("celebrating-50-years-of-kids-coding"))key="rabbit";
  if(site==="experiments.withgoogle.com"&&path.startsWith("/collection/ai"))key="demo";
  if(key){
    const [name,...steps]=guides[key];
    return {name,key,steps};
  }
  const name=active.title||site||"Your activity";
  const instructions=String(active.directions||"").split(/\n+|(?<=[.!?])\s+/).map(line=>line.trim()).filter(Boolean);
  const steps=instructions.map((line,i)=>["Teacher directions · "+(i+1),line]);
  steps.push(["Find the controls","Look for Help, a question mark, or a tutorial inside the program. Find the tool named in your directions."],
    ["Try one action","Try the tool on a small example. What changed? If you’re stuck, choose Help and tell your teacher which tool you tried."],
    ["Check your work","Compare your result with Directions. Follow your teacher’s instructions for saving or showing your work."]);
  return {key:"general",name,steps};
}
