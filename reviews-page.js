(function(){
"use strict";
var grid=document.getElementById("reviewsGrid");
var empty=document.getElementById("reviewsEmpty");
var error=document.getElementById("reviewsError");
if(grid) grid.textContent="";
if(empty) empty.hidden=false;
if(error) error.hidden=true;
})();