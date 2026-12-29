(function(){
"use strict";
var grid=document.getElementById("reviewsGrid"),empty=document.getElementById("reviewsEmpty"),error=document.getElementById("reviewsError"),pageLang=document.documentElement.lang||"hy";
if(!grid||!empty||!error)return;
var endpoint="https://script.google.com/macros/s/AKfycbwwHm5P3LfpCXOvAPojY_ordSLhbT_qnwcou_O7jL77xXYer2vTvauzrlKAe_Jmr_XT/exec";
function makeCard(item){
 var card=document.createElement("article");card.className="review-card";
 var rating=Math.min(5,Math.max(1,parseInt(item.rating,10)||5));
 var stars=document.createElement("div");stars.className="review-stars";stars.setAttribute("aria-label",rating+" / 5");stars.textContent="★".repeat(rating)+"☆".repeat(5-rating);
 var quote=document.createElement("p");quote.className="review-text";quote.textContent=String(item.text||"");
 var author=document.createElement("div");author.className="review-author";
 var name=document.createElement("strong");var rawName=String(item.name||"").trim();name.textContent=rawName==="Արմեն"&&pageLang==="ru"?"Армен":rawName==="Արմեն"&&pageLang==="en"?"Armen":rawName;author.appendChild(name);
 var date=String(item.date||"").trim();if(date){var small=document.createElement("small");small.textContent=date;author.appendChild(small);} if(/[\u0530-\u058F]/.test(String(item.text||""))&&pageLang!=="hy"){var language=document.createElement("small");language.textContent=pageLang==="ru"?"Отзыв на армянском языке":"Review in Armenian";author.appendChild(language);}
 card.append(stars,quote,author);return card;
}
fetch(endpoint+"?action=reviews").then(function(response){if(!response.ok)throw new Error("HTTP "+response.status);return response.json();}).then(function(list){
 if(!Array.isArray(list))throw new Error("Invalid review list");
 grid.textContent="";list.forEach(function(item){grid.appendChild(makeCard(item));});
 empty.hidden=list.length>0;error.hidden=true;
}).catch(function(){empty.hidden=true;error.hidden=false;});
})();