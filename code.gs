// name of labels to cleanup!
var LABELS_TO_DELETE = [ "inbox", "group-name-1", "group-name-2" ];

/* ====================================================================================== */

// Constants for trigger names
var DAILY_TRIGGER_NAME      = "DailyDeleteGmail";
var RESUME_TRIGGER_NAME     = "ResumeDeleteGmail";
var DELETE_AFTER_DAYS       = 365;
var TIMEZONE                = "America/Chicago";
var MAX_THREADS_TO_PROCESS  = 100; // Adjust the number of threads to process in total
var RESUME_FREQUENCY        = 5; // Minutes to wait before the next execution

/* ======================================================================================= */

function Install() {
      
      Logger.log('Installing triggers...');
      
      Uninstall();  // Clear all existing triggers before setting up new ones

      // Set up the new daily trigger
      ScriptApp.newTrigger(DAILY_TRIGGER_NAME)
                .timeBased()
                .everyDays(1)
                .create();
      
      Logger.log('Installation complete.');

};


function Uninstall() {
      
      Logger.log('Uninstalling all triggers...');
      
      var triggers = ScriptApp.getProjectTriggers();
      
      for (var i=0; i < triggers.length; i++) {
          ScriptApp.deleteTrigger(triggers[i]);
      };
      
      Logger.log('All triggers have been removed.');

};


function DailyDeleteGmail() {
  
      Logger.log('Running daily delete for Gmail threads...');

      ClearNonDailyTriggers();   // Clear non-daily (resume) triggers

      ProcessEmails();

      Logger.log('Daily Gmail deletion process complete.');

};


function ResumeDeleteGmail() {
  
      Logger.log('Resuming deletion of Gmail threads...');

      ClearNonDailyTriggers();   // Clear non-daily (resume) triggers

      ProcessEmails();

      Logger.log('Resumed Gmail deletion process complete.');

};

/* ========================================================================================== */

function ProcessEmails() {
    
    var totalThreadsProcessed = 0;
    var labelsProcessed = {};
    var today = new Date();
    var age = new Date(today.setDate(today.getDate() - DELETE_AFTER_DAYS));
    var purge = Utilities.formatDate(age, TIMEZONE, "MM/dd/yyyy");

    LABELS_TO_DELETE.forEach(function(label) {
        
        var threadsToProcess = MAX_THREADS_TO_PROCESS - totalThreadsProcessed;
        if (threadsToProcess <= 0) return; // Skip if the maximum number of threads to process has been reached

        var search = 'label:' + label + ' before:' + purge;
        Logger.log('Searching for threads with label: ' + label);
        
        var threads = GmailApp.search(search, 0, threadsToProcess);
        var threadsToDelete = threads.length;

        Logger.log('Found ' + threadsToDelete + ' threads to delete for label: ' + label);
        
        for (var i=0; i < threadsToDelete; i++) {
              threads[i].moveToTrash();
        };

        totalThreadsProcessed += threadsToDelete;
        labelsProcessed[label] = (labelsProcessed[label] || 0) + threadsToDelete;
    
    });

    // Log the deleted email count per label
    Logger.log('Deleted emails from labels:');
    
    for (var label in labelsProcessed) {
          Logger.log(' • ' + label + ': ' + labelsProcessed[label]);
    };

    // Schedule another run if at the processing limit
    if (totalThreadsProcessed >= MAX_THREADS_TO_PROCESS) {
      
        Logger.log("Reached processing limit, scheduling follow-up...");
        
        ScriptApp.newTrigger(RESUME_TRIGGER_NAME)
                  .timeBased()
                  .after(RESUME_FREQUENCY * 60 * 1000)
                  .create();
    
    } else {
      
        Logger.log('Did not reach processing limit, no follow-up needed.');
    
    };

};  // end function


function ClearNonDailyTriggers() {
    
    var existingTriggers = ScriptApp.getProjectTriggers();
    
    Logger.log('Checking for non-daily triggers...');
    
    for (var i=0; i < existingTriggers.length; i++) {
      
        var trigger = existingTriggers[i];
        
        if (trigger.getHandlerFunction() === RESUME_TRIGGER_NAME) {
          
            ScriptApp.deleteTrigger(trigger);
            Logger.log('Deleted non-daily (resume) trigger: ' + trigger.getUniqueId());
        
        };

    };

};  // end function


function IsDailyTrigger(trigger) {
    
    // Determine if the trigger is the daily trigger.
    return trigger.getHandlerFunction() === DAILY_TRIGGER_NAME && 
            trigger.getEventType() === ScriptApp.EventType.CLOCK;

};  // end function


function IsResumeTrigger(trigger) {
    
    // Determine if the trigger is a resume (10-minute interval) trigger.
    return trigger.getHandlerFunction() === RESUME_TRIGGER_NAME &&
            trigger.getEventType() === ScriptApp.EventType.CLOCK;

};  // end function


function DeleteTriggers() {
    
    var triggers = ScriptApp.getProjectTriggers();

    triggers.forEach(function(trigger) {

        try { ScriptApp.deleteTrigger(trigger); } 
        catch(e) { throw e.message; };

        Utilities.sleep(1000);

    });

};  // end function
